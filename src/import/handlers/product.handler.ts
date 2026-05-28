import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BatchResult, ParsedRow } from '../types';
import { UnitOfMeasure } from '@prisma/client';

const VALID_UOM = new Set(Object.values(UnitOfMeasure));

function col(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const val = row[key]?.trim();
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

function toFloat(value: string): number | undefined {
  const n = parseFloat(value);
  return isNaN(n) ? undefined : n;
}

function toBool(value: string): boolean | undefined {
  const v = value.toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes') return true;
  if (v === 'false' || v === '0' || v === 'no') return false;
  return undefined;
}

@Injectable()
export class ProductImportHandler {
  constructor(private prisma: PrismaService) {}

  async processBatch(organizationId: string, rows: ParsedRow[]): Promise<BatchResult> {
    const skus = rows.map(r => col(r.raw, 'sku')).filter(Boolean);

    const [allCategories, allBrands, allSuppliers, existingProducts] = await Promise.all([
      this.prisma.category.findMany({ select: { id: true, name: true } }),
      this.prisma.brand.findMany({ where: { organizationId }, select: { id: true, name: true } }),
      this.prisma.supplier.findMany({ where: { organizationId }, select: { id: true, name: true } }),
      this.prisma.product.findMany({
        where: { organizationId, sku: { in: skus } },
        select: { id: true, sku: true },
      }),
    ]);

    const categoryMap = new Map(allCategories.map(c => [c.name.toLowerCase(), c.id]));
    const brandMap = new Map(allBrands.map(b => [b.name.toLowerCase(), b.id]));
    const supplierMap = new Map(allSuppliers.map(s => [s.name.toLowerCase(), s.id]));
    const skuMap = new Map(existingProducts.map(p => [p.sku, p.id]));

    const upserts: ReturnType<typeof this.prisma.product.upsert>[] = [];
    const errors: BatchResult['errors'] = [];
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const { rowNumber, raw } of rows) {
      const sku = col(raw, 'sku');
      if (!sku) {
        errors.push({ row: rowNumber, sku: '', reason: 'Missing SKU' });
        skipped++;
        continue;
      }

      const uomRaw = col(raw, 'unitOfMeasure', 'unit_of_measure').toUpperCase();
      if (uomRaw && !VALID_UOM.has(uomRaw as UnitOfMeasure)) {
        errors.push({ row: rowNumber, sku, reason: `Invalid unitOfMeasure: ${uomRaw}` });
        skipped++;
        continue;
      }

      const categoryName = col(raw, 'categoryName', 'category_name');
      const brandName = col(raw, 'brandName', 'brand_name');
      const supplierName = col(raw, 'supplierName', 'supplier_name');
      const parentSku = col(raw, 'parentSku', 'parent_sku');

      const categoryId = categoryName ? (categoryMap.get(categoryName.toLowerCase()) ?? null) : undefined;
      const brandId = brandName ? (brandMap.get(brandName.toLowerCase()) ?? null) : undefined;
      const supplierId = supplierName ? (supplierMap.get(supplierName.toLowerCase()) ?? null) : undefined;
      const parentProductId = parentSku ? (skuMap.get(parentSku) ?? null) : undefined;

      const existingId = skuMap.get(sku);

      if (existingId) {
        // UPDATE — only include non-empty fields
        const data: Record<string, unknown> = {};
        const name = col(raw, 'name');
        if (name) data.name = name;
        if (uomRaw) data.unitOfMeasure = uomRaw;
        const costPrice = col(raw, 'costPrice', 'cost_price');
        if (costPrice) data.costPrice = toFloat(costPrice);
        const sellingPrice = col(raw, 'sellingPrice', 'selling_price');
        if (sellingPrice) data.sellingPrice = toFloat(sellingPrice);
        const barcode = col(raw, 'barcode');
        if (barcode) data.barcode = barcode;
        const description = col(raw, 'description');
        if (description) data.description = description;
        const taxRate = col(raw, 'taxRate', 'tax_rate');
        if (taxRate) data.taxRate = toFloat(taxRate);
        const reorderLevel = col(raw, 'reorderLevel', 'reorder_level');
        if (reorderLevel) data.reorderLevel = toFloat(reorderLevel);
        const minSaleQty = col(raw, 'minSaleQty', 'min_sale_qty');
        if (minSaleQty) data.minSaleQty = toFloat(minSaleQty);
        const isBundle = col(raw, 'isBundle', 'is_bundle');
        if (isBundle) data.isBundle = toBool(isBundle);
        const variantLabel = col(raw, 'variantLabel', 'variant_label');
        if (variantLabel) data.variantLabel = variantLabel;
        const imageUrl = col(raw, 'imageUrl', 'image_url');
        if (imageUrl) data.imageUrl = imageUrl;
        if (categoryId !== undefined) data.categoryId = categoryId;
        if (brandId !== undefined) data.brandId = brandId;
        if (supplierId !== undefined) data.supplierId = supplierId;
        if (parentProductId !== undefined) data.parentProductId = parentProductId;

        upserts.push(
          this.prisma.product.upsert({
            where: { organizationId_sku: { organizationId, sku } },
            create: { organizationId, sku, name: col(raw, 'name') || sku, unitOfMeasure: (uomRaw || 'PIECE') as UnitOfMeasure, sellingPrice: 0, costPrice: 0 },
            update: data,
          }),
        );
        updated++;
      } else {
        // CREATE — validate required fields
        const name = col(raw, 'name');
        if (!name) {
          errors.push({ row: rowNumber, sku, reason: 'Missing required field: name' });
          skipped++;
          continue;
        }
        if (!uomRaw) {
          errors.push({ row: rowNumber, sku, reason: 'Missing required field: unitOfMeasure' });
          skipped++;
          continue;
        }
        const sellingPriceRaw = col(raw, 'sellingPrice', 'selling_price');
        if (!sellingPriceRaw) {
          errors.push({ row: rowNumber, sku, reason: 'Missing required field: sellingPrice' });
          skipped++;
          continue;
        }

        upserts.push(
          this.prisma.product.upsert({
            where: { organizationId_sku: { organizationId, sku } },
            create: {
              organizationId,
              name,
              sku,
              unitOfMeasure: uomRaw as UnitOfMeasure,
              sellingPrice: toFloat(sellingPriceRaw)!,
              costPrice: toFloat(col(raw, 'costPrice', 'cost_price')) ?? 0,
              barcode: col(raw, 'barcode') || undefined,
              description: col(raw, 'description') || undefined,
              taxRate: toFloat(col(raw, 'taxRate', 'tax_rate')) ?? -1,
              reorderLevel: toFloat(col(raw, 'reorderLevel', 'reorder_level')) ?? 0,
              minSaleQty: toFloat(col(raw, 'minSaleQty', 'min_sale_qty')) ?? 1,
              isBundle: toBool(col(raw, 'isBundle', 'is_bundle')) ?? false,
              variantLabel: col(raw, 'variantLabel', 'variant_label') || undefined,
              imageUrl: col(raw, 'imageUrl', 'image_url') || undefined,
              categoryId: categoryId ?? undefined,
              brandId: brandId ?? undefined,
              supplierId: supplierId ?? undefined,
              parentProductId: parentProductId ?? undefined,
            },
            update: {},
          }),
        );
        skuMap.set(sku, 'pending');
        created++;
      }
    }

    if (upserts.length > 0) {
      await this.prisma.$transaction(upserts);
    }

    return { created, updated, skipped, errors };
  }
}
