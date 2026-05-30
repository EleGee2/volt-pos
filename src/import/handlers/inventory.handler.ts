import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BatchResult, ParsedRow, QuantityMode } from '../types';
import { Prisma } from '@prisma/client';

function col(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const val = row[key]?.trim();
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

function toDecimal(value: string): Prisma.Decimal | undefined {
  const n = parseFloat(value);
  return isNaN(n) ? undefined : new Prisma.Decimal(n);
}

@Injectable()
export class InventoryImportHandler {
  constructor(private readonly prisma: PrismaService) {}

  async processBatch(
    organizationId: string,
    rows: ParsedRow[],
    quantityMode: QuantityMode,
    locationDictionary: Record<string, string>,
  ): Promise<BatchResult> {
    const skus = rows.map(r => col(r.raw, 'sku')).filter(Boolean);

    const existingProducts = await this.prisma.product.findMany({
      where: { organizationId, sku: { in: skus } },
      select: { id: true, sku: true },
    });
    const productMap = new Map(existingProducts.map(p => [p.sku, p.id]));

    // Pre-flight: collect valid (productId, locationId) pairs for this batch
    type ValidRow = { rowNumber: number; sku: string; productId: string; locationId: string; qty: Prisma.Decimal };
    const validRows: ValidRow[] = [];
    const errors: BatchResult['errors'] = [];
    let skipped = 0;

    for (const { rowNumber, raw } of rows) {
      const sku = col(raw, 'sku');
      if (!sku) {
        errors.push({ row: rowNumber, sku: '', reason: 'Missing SKU' });
        skipped++;
        continue;
      }

      const productId = productMap.get(sku);
      if (!productId) {
        errors.push({ row: rowNumber, sku, reason: `Unknown SKU: ${sku}` });
        skipped++;
        continue;
      }

      const locationKey = col(raw, 'locationName', 'location_name').trim().toLowerCase();
      if (!locationKey) {
        errors.push({ row: rowNumber, sku, reason: 'Missing locationName' });
        skipped++;
        continue;
      }

      const locationId = locationDictionary[locationKey];
      if (!locationId) {
        errors.push({
          row: rowNumber,
          sku,
          reason: `Unknown location: ${col(raw, 'locationName', 'location_name')}`,
        });
        skipped++;
        continue;
      }

      const qty = toDecimal(col(raw, 'quantity'));
      if (qty === undefined) {
        errors.push({ row: rowNumber, sku, reason: 'Invalid quantity: must be a number' });
        skipped++;
        continue;
      }
      if (quantityMode === 'set' && qty.lessThan(0)) {
        errors.push({ row: rowNumber, sku, reason: 'Invalid quantity: must be >= 0 for set mode' });
        skipped++;
        continue;
      }

      validRows.push({ rowNumber, sku, productId, locationId, qty });
    }

    if (validRows.length === 0) {
      return { created: 0, updated: 0, skipped, errors };
    }

    // Single query to find existing records — determines create vs update counts
    const pairs = validRows.map(r => ({ productId: r.productId, locationId: r.locationId }));
    const existing = await this.prisma.inventoryLevel.findMany({
      where: { OR: pairs },
      select: { productId: true, locationId: true },
    });
    const existingSet = new Set(existing.map(e => `${e.productId}:${e.locationId}`));

    let created = 0;
    let updated = 0;

    const upserts = validRows.map(({ productId, locationId, qty }) => {
      const key = `${productId}:${locationId}`;
      if (existingSet.has(key)) {
        updated++;
      } else {
        created++;
      }
      return this.prisma.inventoryLevel.upsert({
        where: { productId_locationId: { productId, locationId } },
        create: { productId, locationId, currentQuantity: qty },
        update: {
          currentQuantity: quantityMode === 'set' ? qty : { increment: qty },
        },
      });
    });

    await this.prisma.$transaction(upserts);

    return { created, updated, skipped, errors };
  }
}
