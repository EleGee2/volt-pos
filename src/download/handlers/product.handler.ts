import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { IExportHandler, ExportFilters, ExportPageResult } from '../types';

const PAGE_SIZE = 500;

const ALL_COLUMNS = [
  'sku',
  'name',
  'barcode',
  'category',
  'unitOfMeasure',
  'costPrice',
  'sellingPrice',
  'taxRate',
  'reorderLevel',
  'isBundle',
  'isActive',
  'brand',
  'supplier',
  'description',
  'locationName',
  'currentQuantity',
  'reservedQuantity',
];

@Injectable()
export class ProductExportHandler implements IExportHandler {
  constructor(private readonly prisma: PrismaService) {}

  getAllColumns(): string[] {
    return ALL_COLUMNS;
  }

  async count(organizationId: string, filters: ExportFilters): Promise<number> {
    return this.prisma.product.count({
      where: this.buildProductWhere(organizationId, filters),
    });
  }

  async queryPage(
    organizationId: string,
    filters: ExportFilters,
    cursor?: string,
  ): Promise<ExportPageResult> {
    const where = this.buildProductWhere(organizationId, filters);

    const products = await this.prisma.product.findMany({
      take: PAGE_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      where,
      orderBy: { id: 'asc' },
      include: {
        category: { select: { name: true } },
        brand: { select: { name: true } },
        supplier: { select: { name: true } },
        inventoryLevels: {
          where: filters.locationId ? { locationId: filters.locationId } : undefined,
          include: { location: { select: { name: true } } },
        },
      },
    });

    const rows: Record<string, string>[] = [];
    for (const product of products) {
      const base: Record<string, string> = {
        sku: product.sku,
        name: product.name,
        barcode: product.barcode ?? '',
        category: product.category?.name ?? '',
        unitOfMeasure: product.unitOfMeasure,
        costPrice: product.costPrice.toString(),
        sellingPrice: product.sellingPrice.toString(),
        taxRate: product.taxRate.toString(),
        reorderLevel: product.reorderLevel.toString(),
        isBundle: String(product.isBundle),
        isActive: String(product.isActive),
        brand: product.brand?.name ?? '',
        supplier: product.supplier?.name ?? '',
        description: product.description ?? '',
      };

      if (product.inventoryLevels.length === 0) {
        rows.push({ ...base, locationName: '', currentQuantity: '', reservedQuantity: '' });
      } else {
        for (const level of product.inventoryLevels) {
          rows.push({
            ...base,
            locationName: level.location.name,
            currentQuantity: level.currentQuantity.toString(),
            reservedQuantity: level.reservedQuantity.toString(),
          });
        }
      }
    }

    const nextCursor =
      products.length === PAGE_SIZE ? products[products.length - 1].id : undefined;

    return { rows, nextCursor };
  }

  private buildProductWhere(organizationId: string, filters: ExportFilters) {
    return {
      organizationId,
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
    };
  }
}
