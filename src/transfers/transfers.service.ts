import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransferArg, UpdateTransferArg, ReceiveTransferArg } from './types';
import { generateRandomChars } from '@common/utils';

@Injectable()
export class TransfersService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Create ──────────────────────────────────────────────────────────────

  async createTransfer(
    organizationId: string,
    userId: string,
    role: string,
    dto: CreateTransferArg,
  ) {
    if (dto.sourceLocationId === dto.destLocationId) {
      throw new BadRequestException('Source and destination locations must be different');
    }

    await this.assertManagerAtLocation(userId, role, dto.sourceLocationId);

    const [source, dest] = await Promise.all([
      this.prisma.location.findFirst({ where: { id: dto.sourceLocationId, organizationId, isActive: true } }),
      this.prisma.location.findFirst({ where: { id: dto.destLocationId, organizationId, isActive: true } }),
    ]);
    if (!source) throw new NotFoundException('Source location not found');
    if (!dest) throw new NotFoundException('Destination location not found');

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, organizationId, isActive: true },
    });
    if (products.length !== productIds.length) {
      throw new NotFoundException('One or more products not found');
    }

    const referenceNumber = this.generateRef();

    return this.prisma.$transaction(async (tx) => {
      const transfer = await tx.stockTransfer.create({
        data: {
          organizationId,
          referenceNumber,
          sourceLocationId: dto.sourceLocationId,
          destLocationId: dto.destLocationId,
          notes: dto.notes,
          createdById: userId,
          items: {
            create: dto.items.map((item) => ({
              productId: item.productId,
              qtyDispatched: item.qtyDispatched,
            })),
          },
        },
        include: this.itemInclude(),
      });
      return this.serializeTransfer(transfer);
    });
  }

  // ─── List / Get ───────────────────────────────────────────────────────────

  async listTransfers(
    organizationId: string,
    filters: {
      status?: string;
      sourceLocationId?: string;
      destLocationId?: string;
    },
    page: number,
    limit: number,
  ) {
    const skip = (page - 1) * limit;
    const where: Prisma.StockTransferWhereInput = {
      organizationId,
      ...(filters.status ? { status: filters.status as any } : {}),
      ...(filters.sourceLocationId ? { sourceLocationId: filters.sourceLocationId } : {}),
      ...(filters.destLocationId ? { destLocationId: filters.destLocationId } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockTransfer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sourceLocation: { select: { name: true } },
          destLocation: { select: { name: true } },
        },
      }),
      this.prisma.stockTransfer.count({ where }),
    ]);

    return {
      data: data.map((t) => ({
        ...t,
        sourceLocationName: (t as any).sourceLocation?.name,
        destLocationName: (t as any).destLocation?.name,
      })),
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }

  async getTransfer(id: string, organizationId: string) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, organizationId },
      include: {
        ...this.itemInclude(),
        sourceLocation: { select: { name: true } },
        destLocation: { select: { name: true } },
      },
    });
    if (!transfer) throw new NotFoundException('Transfer not found');
    return this.serializeTransfer(transfer as any);
  }

  // ─── Update (DRAFT only) ─────────────────────────────────────────────────

  async updateTransfer(
    id: string,
    organizationId: string,
    userId: string,
    role: string,
    dto: UpdateTransferArg,
  ) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, organizationId },
    });
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (transfer.status !== 'DRAFT') {
      throw new BadRequestException('Only DRAFT transfers can be updated');
    }

    await this.assertManagerAtLocation(userId, role, transfer.sourceLocationId);

    return this.prisma.$transaction(async (tx) => {
      if (dto.items) {
        const productIds = dto.items.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds }, organizationId, isActive: true },
        });
        if (products.length !== productIds.length) {
          throw new NotFoundException('One or more products not found');
        }

        await tx.stockTransferItem.deleteMany({ where: { transferId: id } });
        await tx.stockTransferItem.createMany({
          data: dto.items.map((item) => ({
            transferId: id,
            productId: item.productId,
            qtyDispatched: item.qtyDispatched,
          })),
        });
      }

      const updated = await tx.stockTransfer.update({
        where: { id },
        data: { ...(dto.notes !== undefined ? { notes: dto.notes } : {}) },
        include: this.itemInclude(),
      });
      return this.serializeTransfer(updated);
    });
  }

  // ─── Dispatch: DRAFT → IN_TRANSIT ────────────────────────────────────────

  async dispatchTransfer(
    id: string,
    organizationId: string,
    userId: string,
    role: string,
  ) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, organizationId },
      include: { items: { include: { product: { select: { sku: true, name: true } } } } },
    });
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (transfer.status !== 'DRAFT') {
      throw new BadRequestException('Only DRAFT transfers can be dispatched');
    }
    if (transfer.items.length === 0) {
      throw new BadRequestException('Transfer must have at least one item');
    }

    await this.assertManagerAtLocation(userId, role, transfer.sourceLocationId);

    return this.prisma.$transaction(async (tx) => {
      // Check stock for all items first (fail fast before any mutations)
      for (const item of transfer.items) {
        const level = await tx.inventoryLevel.findUnique({
          where: {
            productId_locationId: {
              productId: item.productId,
              locationId: transfer.sourceLocationId,
            },
          },
        });

        const available = level ? level.currentQuantity : new Prisma.Decimal(0);
        if (available.lessThan(item.qtyDispatched)) {
          throw new BadRequestException(
            `Insufficient stock for "${(item as any).product.name}" (${(item as any).product.sku}): ` +
            `available ${available.toFixed(3)}, requested ${item.qtyDispatched.toFixed(3)}`,
          );
        }
      }

      // Deduct source inventory + create TRANSFER_OUT movements
      for (const item of transfer.items) {
        await tx.inventoryLevel.update({
          where: {
            productId_locationId: {
              productId: item.productId,
              locationId: transfer.sourceLocationId,
            },
          },
          data: { currentQuantity: { decrement: item.qtyDispatched } },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            locationId: transfer.sourceLocationId,
            movementType: 'TRANSFER_OUT',
            quantityDelta: new Prisma.Decimal(item.qtyDispatched).negated(),
            referenceId: transfer.id,
            createdBy: userId,
          },
        });
      }

      const updated = await tx.stockTransfer.update({
        where: { id },
        data: {
          status: 'IN_TRANSIT',
          dispatchedAt: new Date(),
          dispatchedById: userId,
        },
        include: this.itemInclude(),
      });
      return this.serializeTransfer(updated);
    });
  }

  // ─── Receive: IN_TRANSIT → RECEIVED ──────────────────────────────────────

  async receiveTransfer(
    id: string,
    organizationId: string,
    userId: string,
    role: string,
    dto: ReceiveTransferArg,
  ) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, organizationId },
      include: { items: true },
    });
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (transfer.status !== 'IN_TRANSIT') {
      throw new BadRequestException('Only IN_TRANSIT transfers can be received');
    }

    await this.assertManagerAtLocation(userId, role, transfer.destLocationId);

    // Validate dto.items matches transfer items exactly
    const transferProductIds = new Set(transfer.items.map((i) => i.productId));
    const receivedProductIds = new Set(dto.items.map((i) => i.productId));

    for (const id of transferProductIds) {
      if (!receivedProductIds.has(id)) {
        throw new BadRequestException(`Missing received quantity for product ${id}`);
      }
    }
    for (const id of receivedProductIds) {
      if (!transferProductIds.has(id)) {
        throw new BadRequestException(`Product ${id} is not part of this transfer`);
      }
    }

    // Validate qtyReceived <= qtyDispatched for each item
    const itemMap = new Map(transfer.items.map((i) => [i.productId, i]));
    for (const received of dto.items) {
      const item = itemMap.get(received.productId)!;
      if (new Prisma.Decimal(received.qtyReceived).greaterThan(item.qtyDispatched)) {
        throw new BadRequestException(
          `Received quantity (${received.qtyReceived}) cannot exceed dispatched quantity (${item.qtyDispatched}) for product ${received.productId}`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      for (const received of dto.items) {
        const qtyReceived = new Prisma.Decimal(received.qtyReceived);

        // Update transfer item with received quantity
        await tx.stockTransferItem.updateMany({
          where: { transferId: transfer.id, productId: received.productId },
          data: { qtyReceived },
        });

        // Add to destination inventory
        await tx.inventoryLevel.upsert({
          where: {
            productId_locationId: {
              productId: received.productId,
              locationId: transfer.destLocationId,
            },
          },
          create: {
            productId: received.productId,
            locationId: transfer.destLocationId,
            currentQuantity: qtyReceived,
          },
          update: { currentQuantity: { increment: qtyReceived } },
        });

        // Create TRANSFER_IN stock movement
        await tx.stockMovement.create({
          data: {
            productId: received.productId,
            locationId: transfer.destLocationId,
            movementType: 'TRANSFER_IN',
            quantityDelta: qtyReceived,
            referenceId: transfer.id,
            createdBy: userId,
          },
        });
      }

      const updated = await tx.stockTransfer.update({
        where: { id: transfer.id },
        data: {
          status: 'RECEIVED',
          receivedAt: new Date(),
          receivedById: userId,
        },
        include: this.itemInclude(),
      });
      return this.serializeTransfer(updated);
    });
  }

  // ─── Cancel (DRAFT only) ─────────────────────────────────────────────────

  async cancelTransfer(id: string, organizationId: string, userId: string, role: string) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, organizationId },
    });
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (transfer.status !== 'DRAFT') {
      throw new BadRequestException('Only DRAFT transfers can be cancelled');
    }

    await this.assertManagerAtLocation(userId, role, transfer.sourceLocationId);

    const updated = await this.prisma.stockTransfer.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: this.itemInclude(),
    });
    return this.serializeTransfer(updated);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async assertManagerAtLocation(userId: string, role: string, locationId: string) {
    const isOrgWide = role === 'OWNER' || role === 'SUPER_ADMIN';
    if (isOrgWide) return;

    const assignment = await this.prisma.userLocationRole.findUnique({
      where: { userId_locationId: { userId, locationId } },
      include: { role: true },
    });

    if (!assignment) {
      throw new ForbiddenException('You are not assigned to this location');
    }

    const assignedRole = assignment.role.name;
    if (assignedRole === 'CASHIER') {
      throw new ForbiddenException('Only managers can perform transfer operations');
    }
  }

  private generateRef(): string {
    const year = new Date().getFullYear();
    return `TRN-${year}-${generateRandomChars(6, 'alphanum').toUpperCase()}`;
  }

  private itemInclude() {
    return {
      items: {
        include: {
          product: { select: { name: true, sku: true } },
        },
      },
    };
  }

  private serializeTransfer(transfer: any) {
    return {
      ...transfer,
      items: transfer.items?.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name,
        productSku: item.product?.sku,
        qtyDispatched: Number(item.qtyDispatched),
        qtyReceived: item.qtyReceived != null ? Number(item.qtyReceived) : null,
      })),
      sourceLocationName: transfer.sourceLocation?.name,
      destLocationName: transfer.destLocation?.name,
    };
  }
}
