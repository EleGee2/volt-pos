import { Logger } from '@nestjs/common';
import { WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJob, QueueName } from '../queue/constants';
import { QueueWorker } from '../queue/decorator';
import { ProductImportHandler } from './handlers/product.handler';
import { InventoryImportHandler } from './handlers/inventory.handler';
import { BatchJobData, InventoryBatchJobData, InventoryChunkJobData } from './types';

@QueueWorker(QueueName.ImportBatch, { concurrency: 5 })
export class ImportBatchWorker extends WorkerHost {
  private readonly logger = new Logger(ImportBatchWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly productHandler: ProductImportHandler,
    private readonly inventoryHandler: InventoryImportHandler,
    @InjectQueue(QueueName.Import) private readonly importQueue: Queue,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case ImportJob.ImportProductBatch:
        return this.processCatalogBatch(job.data as BatchJobData);
      case ImportJob.ImportInventoryBatch:
        return this.processInventoryBatch(job.data as InventoryBatchJobData);
      default:
        this.logger.warn(`No handler for batch job: ${job.name}`);
    }
  }

  private async processCatalogBatch(data: BatchJobData): Promise<void> {
    const { importJobId, organizationId, entityType, rows } = data;

    const result = entityType === 'product'
      ? await this.productHandler.processBatch(organizationId, rows)
      : (() => { throw new Error(`Unknown entity type: ${entityType}`); })();

    if (result.errors.length > 0) {
      await this.prisma.importJobError.createMany({
        data: result.errors.map(e => ({ jobId: importJobId, row: e.row, sku: e.sku, reason: e.reason })),
      });
    }

    const updated = await this.prisma.importJob.update({
      where: { id: importJobId },
      data: {
        processedRows: { increment: rows.length },
        createdCount: { increment: result.created },
        updatedCount: { increment: result.updated },
        skippedCount: { increment: result.skipped },
        errorCount: { increment: result.errors.length },
        pendingCatalogBatches: { decrement: 1 },
      },
    });

    if (updated.pendingCatalogBatches === 0) {
      if (updated.hasInventoryPhase) {
        const chunkData: InventoryChunkJobData = {
          importJobId,
          organizationId,
          fileUrl: updated.fileUrl,
          quantityMode: updated.quantityMode as 'set' | 'increment',
        };
        await this.importQueue.add(ImportJob.ImportInventoryChunk, chunkData, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnFail: false,
        });
        await this.prisma.importJob.update({
          where: { id: importJobId },
          data: { status: 'INVENTORY_PROCESSING' },
        });
      } else {
        await this.prisma.importJob.update({
          where: { id: importJobId },
          data: { status: 'COMPLETED', completedAt: new Date() },
        });
      }
    }
  }

  private async processInventoryBatch(data: InventoryBatchJobData): Promise<void> {
    const { importJobId, organizationId, rows, quantityMode, locationDictionary } = data;

    const result = await this.inventoryHandler.processBatch(
      organizationId,
      rows,
      quantityMode,
      locationDictionary,
    );

    if (result.errors.length > 0) {
      await this.prisma.importJobError.createMany({
        data: result.errors.map(e => ({ jobId: importJobId, row: e.row, sku: e.sku, reason: e.reason })),
      });
    }

    const updated = await this.prisma.importJob.update({
      where: { id: importJobId },
      data: {
        processedRows: { increment: rows.length },
        createdCount: { increment: result.created },
        updatedCount: { increment: result.updated },
        skippedCount: { increment: result.skipped },
        errorCount: { increment: result.errors.length },
        pendingBatches: { decrement: 1 },
      },
    });

    if (updated.pendingBatches === 0) {
      await this.prisma.importJob.update({
        where: { id: importJobId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
    }
  }
}
