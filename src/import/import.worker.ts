import { Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { WorkerHost } from '@nestjs/bullmq';
import { Queue, Job } from 'bullmq';
import { parse } from 'csv-parse/sync';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJob, QueueName } from '../queue/constants';
import { QueueWorker } from '../queue/decorator';
import {
  ChunkerJobData,
  BatchJobData,
  ParsedRow,
  InventoryChunkJobData,
  InventoryBatchJobData,
} from './types';

const CHUNK_SIZE = 500;

function col(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const val = row[key]?.trim();
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

@QueueWorker(QueueName.Import)
export class ImportWorker extends WorkerHost {
  private readonly logger = new Logger(ImportWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QueueName.ImportBatch) private readonly batchQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ChunkerJobData | InventoryChunkJobData, void, string>): Promise<void> {
    switch (job.name) {
      case ImportJob.ImportProduct:
        return this.chunkCatalog(job.data as ChunkerJobData);
      case ImportJob.ImportInventoryChunk:
        return this.chunkInventory(job.data as InventoryChunkJobData);
      default:
        this.logger.warn(`No handler for import job: ${job.name}`);
    }
  }

  // ── Phase 1: Catalog chunker ──────────────────────────────────────────────

  private async chunkCatalog({
    importJobId,
    organizationId,
    fileUrl,
    quantityMode,
  }: ChunkerJobData): Promise<void> {
    await this.prisma.importJob.update({
      where: { id: importJobId },
      data: { status: 'CHUNKING' },
    });

    const response = await fetch(fileUrl);
    if (!response.ok) {
      await this.prisma.importJob.update({ where: { id: importJobId }, data: { status: 'FAILED' } });
      throw new Error(`S3 fetch failed: ${response.status} ${response.statusText}`);
    }

    const rawRows: Record<string, string>[] = parse(await response.text(), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (rawRows.length === 0) {
      await this.prisma.importJob.update({
        where: { id: importJobId },
        data: { totalRows: 0, pendingCatalogBatches: 0, status: 'COMPLETED', completedAt: new Date() },
      });
      return;
    }

    // Detect inventory columns — any row with locationName/location_name AND quantity
    const hasInventoryPhase = rawRows.some(
      r => (col(r, 'locationName', 'location_name') !== '') && col(r, 'quantity') !== '',
    );

    // Deduplicate by SKU: First Row Wins — collect conflict errors for later bulk-insert
    const seenSkus = new Map<string, { rowNumber: number; sellingPrice: string }>();
    const catalogRows: ParsedRow[] = [];
    const conflictErrors: Array<{ row: number; sku: string; reason: string }> = [];

    for (let i = 0; i < rawRows.length; i++) {
      const raw = rawRows[i];
      const sku = col(raw, 'sku');
      if (!sku) continue;
      const rowNumber = i + 2;

      const existing = seenSkus.get(sku);
      if (!existing) {
        seenSkus.set(sku, { rowNumber, sellingPrice: col(raw, 'sellingPrice', 'selling_price') });
        catalogRows.push({ rowNumber, raw });
      } else {
        const thisPrice = col(raw, 'sellingPrice', 'selling_price');
        if (thisPrice && thisPrice !== existing.sellingPrice) {
          conflictErrors.push({
            row: rowNumber,
            sku,
            reason: `Duplicate SKU: catalog fields ignored (first row wins). Price conflict: row has sellingPrice=${thisPrice}, accepted value=${existing.sellingPrice}`,
          });
        }
      }
    }

    // Persist conflict warnings up front
    if (conflictErrors.length > 0) {
      await this.prisma.importJobError.createMany({
        data: conflictErrors.map(e => ({ jobId: importJobId, ...e })),
      });
    }

    // Chunk deduplicated catalog rows
    const batches: ParsedRow[][] = [];
    for (let i = 0; i < catalogRows.length; i += CHUNK_SIZE) {
      batches.push(catalogRows.slice(i, i + CHUNK_SIZE));
    }

    await this.prisma.importJob.update({
      where: { id: importJobId },
      data: {
        totalRows: rawRows.length,
        pendingCatalogBatches: batches.length,
        hasInventoryPhase,
        quantityMode,
        status: 'CATALOG_PROCESSING',
        errorCount: { increment: conflictErrors.length },
      },
    });

    for (let i = 0; i < batches.length; i++) {
      const data: BatchJobData = {
        importJobId,
        organizationId,
        entityType: 'product',
        batchIndex: i,
        rows: batches[i],
      };
      await this.batchQueue.add(ImportJob.ImportProductBatch, data);
    }
  }

  // ── Phase 2: Inventory chunker ────────────────────────────────────────────

  private async chunkInventory({
    importJobId,
    organizationId,
    fileUrl,
    quantityMode,
  }: InventoryChunkJobData): Promise<void> {
    const response = await fetch(fileUrl);
    if (!response.ok) {
      await this.prisma.importJob.update({ where: { id: importJobId }, data: { status: 'FAILED' } });
      throw new Error(`S3 fetch (inventory phase) failed: ${response.status} ${response.statusText}`);
    }

    const rawRows: Record<string, string>[] = parse(await response.text(), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    // Build location dictionary once: name.trim().toLowerCase() → locationId
    const locations = await this.prisma.location.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true },
    });
    const locationDictionary: Record<string, string> = {};
    for (const loc of locations) {
      locationDictionary[loc.name.trim().toLowerCase()] = loc.id;
    }

    // Extract rows that have both locationName and quantity
    const inventoryRows: ParsedRow[] = rawRows
      .map((r, i) => ({ rowNumber: i + 2, raw: r }))
      .filter(({ raw }) =>
        col(raw, 'locationName', 'location_name') !== '' && col(raw, 'quantity') !== '',
      );

    if (inventoryRows.length === 0) {
      await this.prisma.importJob.update({
        where: { id: importJobId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
      return;
    }

    const batches: ParsedRow[][] = [];
    for (let i = 0; i < inventoryRows.length; i += CHUNK_SIZE) {
      batches.push(inventoryRows.slice(i, i + CHUNK_SIZE));
    }

    await this.prisma.importJob.update({
      where: { id: importJobId },
      data: { pendingBatches: batches.length, status: 'INVENTORY_PROCESSING' },
    });

    for (let i = 0; i < batches.length; i++) {
      const data: InventoryBatchJobData = {
        importJobId,
        organizationId,
        batchIndex: i,
        rows: batches[i],
        quantityMode,
        locationDictionary,
      };
      await this.batchQueue.add(ImportJob.ImportInventoryBatch, data);
    }
  }
}
