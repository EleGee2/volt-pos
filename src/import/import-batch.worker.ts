import { Logger } from '@nestjs/common';
import { WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJob, QueueName } from '../queue/constants';
import { QueueWorker } from '../queue/decorator';
import { ProductImportHandler } from './handlers/product.handler';
import { BatchJobData } from './types';

@QueueWorker(QueueName.ImportBatch, { concurrency: 5 })
export class ImportBatchWorker extends WorkerHost {
  private readonly logger = new Logger(ImportBatchWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly productHandler: ProductImportHandler,
  ) {
    super();
  }

  async process(job: Job<BatchJobData, void, string>): Promise<void> {
    const { importJobId, entityType, organizationId, rows } = job.data;

    switch (job.name) {
      case ImportJob.ImportProductBatch:
        return this.processBatch(importJobId, organizationId, entityType, rows);
      default:
        this.logger.warn(`No handler for batch job: ${job.name}`);
    }
  }

  private async processBatch(
    importJobId: string,
    organizationId: string,
    entityType: string,
    rows: BatchJobData['rows'],
  ): Promise<void> {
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
