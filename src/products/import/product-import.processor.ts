import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { parse } from 'csv-parse/sync';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ImportJobData,
  ImportJobResult,
  ImportRowError,
} from './product-import.types';

const VALID_UOM = new Set([
  'PIECE',
  'METER',
  'ROLL',
  'COIL',
  'CARTON',
  'KILOGRAM',
  'GRAM',
  'BOX',
  'BAG',
  'PAIR',
]);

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

@Processor('product-import')
export class ProductImportProcessor extends WorkerHost {
  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<ImportJobData>): Promise<ImportJobResult> {
    const { organizationId, fileUrl } = job.data;

    // A — Fetch CSV from S3
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch CSV: ${response.status} ${response.statusText}`);
    }
    const csvContent = await response.text();

    // B — Parse CSV
    const rows: Record<string, string>[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const total = rows.length;
    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors: ImportRowError[] = [];

    // Pre-load lookup tables
    const [allCategories, allBrands, allSuppliers, allProducts] =
      await Promise.all([
        this.prisma.category.findMany({ select: { id: true, name: true } }),
        this.prisma.brand.findMany({
          where: { organizationId },
          select: { id: true, name: true },
        }),
        this.prisma.supplier.findMany({
          where: { organizationId },
          select: { id: true, name: true },
        }),
        this.prisma.product.findMany({
          where: { organizationId },
          select: { id: true, sku: true },
        }),
      ]);

    const categoryMap = new Map(
      allCategories.map((c) => [c.name.toLowerCase(), c.id]),
    );
    const brandMap = new Map(
      allBrands.map((b) => [b.name.toLowerCase(), b.id]),
    );
    const supplierMap = new Map(
      allSuppliers.map((s) => [s.name.toLowerCase(), s.id]),
    );
    const skuMap = new Map(allProducts.map((p) => [p.sku, p.id]));

    // C — Row loop
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // 1-based + header row
      const sku = col(row, 'sku');

      if (!sku) {
        errors.push({ row: rowNum, sku: '', reason: 'Missing SKU' });
        skipped++;
        await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
        continue;
      }

      try {
        const existingId = skuMap.get(sku);

        // Resolve FK names → IDs
        const categoryName = col(row, 'categoryName', 'category_name');
        const brandName = col(row, 'brandName', 'brand_name');
        const supplierName = col(row, 'supplierName', 'supplier_name');
        const parentSku = col(row, 'parentSku', 'parent_sku');

        const categoryId = categoryName
          ? (categoryMap.get(categoryName.toLowerCase()) ?? null)
          : undefined;
        const brandId = brandName
          ? (brandMap.get(brandName.toLowerCase()) ?? null)
          : undefined;
        const supplierId = supplierName
          ? (supplierMap.get(supplierName.toLowerCase()) ?? null)
          : undefined;
        const parentProductId = parentSku
          ? (skuMap.get(parentSku) ?? null)
          : undefined;

        // UoM validation
        const uomRaw = col(row, 'unitOfMeasure', 'unit_of_measure').toUpperCase();
        if (uomRaw && !VALID_UOM.has(uomRaw)) {
          errors.push({
            row: rowNum,
            sku,
            reason: `Invalid unitOfMeasure: ${uomRaw}`,
          });
          skipped++;
          await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
          continue;
        }

        if (existingId) {
          // UPDATE — only include non-empty fields
          const updateData: Record<string, unknown> = {};
          const name = col(row, 'name');
          if (name) updateData.name = name;
          if (uomRaw) updateData.unitOfMeasure = uomRaw;
          const costPrice = col(row, 'costPrice', 'cost_price');
          if (costPrice) updateData.costPrice = toFloat(costPrice);
          const sellingPrice = col(row, 'sellingPrice', 'selling_price');
          if (sellingPrice) updateData.sellingPrice = toFloat(sellingPrice);
          const barcode = col(row, 'barcode');
          if (barcode) updateData.barcode = barcode;
          const description = col(row, 'description');
          if (description) updateData.description = description;
          const taxRate = col(row, 'taxRate', 'tax_rate');
          if (taxRate) updateData.taxRate = toFloat(taxRate);
          const reorderLevel = col(row, 'reorderLevel', 'reorder_level');
          if (reorderLevel) updateData.reorderLevel = toFloat(reorderLevel);
          const minSaleQty = col(row, 'minSaleQty', 'min_sale_qty');
          if (minSaleQty) updateData.minSaleQty = toFloat(minSaleQty);
          const isBundle = col(row, 'isBundle', 'is_bundle');
          if (isBundle) updateData.isBundle = toBool(isBundle);
          const variantLabel = col(row, 'variantLabel', 'variant_label');
          if (variantLabel) updateData.variantLabel = variantLabel;
          const imageUrl = col(row, 'imageUrl', 'image_url');
          if (imageUrl) updateData.imageUrl = imageUrl;
          if (categoryId !== undefined) updateData.categoryId = categoryId;
          if (brandId !== undefined) updateData.brandId = brandId;
          if (supplierId !== undefined) updateData.supplierId = supplierId;
          if (parentProductId !== undefined) updateData.parentProductId = parentProductId;

          await this.prisma.product.update({
            where: { id: existingId },
            data: updateData,
          });
          updated++;
        } else {
          // CREATE — validate required fields
          const name = col(row, 'name');
          if (!name) {
            errors.push({ row: rowNum, sku, reason: 'Missing required field: name' });
            skipped++;
            await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
            continue;
          }
          if (!uomRaw) {
            errors.push({ row: rowNum, sku, reason: 'Missing required field: unitOfMeasure' });
            skipped++;
            await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
            continue;
          }
          const sellingPriceRaw = col(row, 'sellingPrice', 'selling_price');
          if (!sellingPriceRaw) {
            errors.push({ row: rowNum, sku, reason: 'Missing required field: sellingPrice' });
            skipped++;
            await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
            continue;
          }

          const newProduct = await this.prisma.product.create({
            data: {
              organizationId,
              name,
              sku,
              unitOfMeasure: uomRaw as any,
              sellingPrice: toFloat(sellingPriceRaw)!,
              costPrice: toFloat(col(row, 'costPrice', 'cost_price')) ?? 0,
              barcode: col(row, 'barcode') || undefined,
              description: col(row, 'description') || undefined,
              taxRate: toFloat(col(row, 'taxRate', 'tax_rate')) ?? -1,
              reorderLevel: toFloat(col(row, 'reorderLevel', 'reorder_level')) ?? 0,
              minSaleQty: toFloat(col(row, 'minSaleQty', 'min_sale_qty')) ?? 1,
              isBundle: toBool(col(row, 'isBundle', 'is_bundle')) ?? false,
              variantLabel: col(row, 'variantLabel', 'variant_label') || undefined,
              imageUrl: col(row, 'imageUrl', 'image_url') || undefined,
              categoryId: categoryId ?? undefined,
              brandId: brandId ?? undefined,
              supplierId: supplierId ?? undefined,
              parentProductId: parentProductId ?? undefined,
            },
          });
          skuMap.set(sku, newProduct.id);
          created++;
        }
      } catch (err: any) {
        errors.push({
          row: rowNum,
          sku,
          reason: err?.message ?? 'Unknown error',
        });
        skipped++;
      }

      await job.updateProgress({ processed: i + 1, total, created, updated, skipped, errors });
    }

    return {
      processed: total,
      total,
      created,
      updated,
      skipped,
      errors,
      completedAt: new Date().toISOString(),
    };
  }
}
