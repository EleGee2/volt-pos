import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { IExportHandler, ExportFilters, ExportPageResult } from '../types';

const PAGE_SIZE = 500;

const ALL_COLUMNS = ['id', 'name', 'phone', 'creditLimit', 'createdAt'];

@Injectable()
export class CustomerExportHandler implements IExportHandler {
  constructor(private readonly prisma: PrismaService) {}

  getAllColumns(): string[] {
    return ALL_COLUMNS;
  }

  async count(organizationId: string, filters: ExportFilters): Promise<number> {
    return this.prisma.customer.count({
      where: this.buildWhere(organizationId, filters),
    });
  }

  async queryPage(
    organizationId: string,
    filters: ExportFilters,
    cursor?: string,
  ): Promise<ExportPageResult> {
    const where = this.buildWhere(organizationId, filters);

    const customers = await this.prisma.customer.findMany({
      take: PAGE_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      where,
      orderBy: { id: 'asc' },
    });

    const rows = customers.map((c) => ({
      id: c.id,
      name: c.name,
      phone: c.phone ?? '',
      creditLimit: c.creditLimit.toString(),
      createdAt: c.createdAt.toISOString(),
    }));

    const nextCursor =
      customers.length === PAGE_SIZE ? customers[customers.length - 1].id : undefined;

    return { rows, nextCursor };
  }

  private buildWhere(organizationId: string, filters: ExportFilters) {
    return {
      organizationId,
      ...(filters.dateFrom || filters.dateTo
        ? {
            createdAt: {
              ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
              ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
            },
          }
        : {}),
    };
  }
}
