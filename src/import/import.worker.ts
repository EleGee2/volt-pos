import { Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { WorkerHost } from '@nestjs/bullmq';
import { Queue, Job } from 'bullmq';
import { parse } from 'csv-parse/sync';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJob, QueueName } from '../queue/constants';
import { QueueWorker } from '../queue/decorator';
import { ChunkerJobData, BatchJobData, ParsedRow } from './types';

const CHUNK_SIZE = 500;

@QueueWorker(QueueName.Import)
export class ImportWorker extends WorkerHost {
  private readonly logger = new Logger(ImportWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QueueName.ImportBatch) private readonly batchQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ChunkerJobData, void, string>): Promise<void> {
    switch (job.name) {
      case ImportJob.ImportProduct:
        return this.chunk(job.data);
      default:
        this.logger.warn(`No handler for import job: ${job.name}`);
    }
  }

  private async chunk({ importJobId, entityType, organizationId, fileUrl }: ChunkerJobData): Promise<void> {
    await this.prisma.importJob.update({
      where: { id: importJobId },
      data: { status: 'CHUNKING' },
    });

    const response = await fetch(fileUrl);
    if (!response.ok) {
      await this.prisma.importJob.update({
        where: { id: importJobId },
        data: { status: 'FAILED' },
      });
      throw new Error(`S3 fetch failed: ${response.status} ${response.statusText}`);
    }

    const csvText = await response.text();
    const rawRows: Record<string, string>[] = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (rawRows.length === 0) {
      await this.prisma.importJob.update({
        where: { id: importJobId },
        data: { totalRows: 0, pendingBatches: 0, status: 'COMPLETED', completedAt: new Date() },
      });
      return;
    }

    const batches: ParsedRow[][] = [];
    for (let i = 0; i < rawRows.length; i += CHUNK_SIZE) {
      batches.push(
        rawRows.slice(i, i + CHUNK_SIZE).map((r, j) => ({ rowNumber: i + j + 2, raw: r })),
      );
    }

    await this.prisma.importJob.update({
      where: { id: importJobId },
      data: { totalRows: rawRows.length, pendingBatches: batches.length, status: 'PROCESSING' },
    });

    const jobName = entityType === 'product' ? ImportJob.ImportProductBatch : null;
    if (!jobName) throw new Error(`Unknown entity type for batching: ${entityType}`);

    for (let i = 0; i < batches.length; i++) {
      const batchData: BatchJobData = {
        importJobId,
        organizationId,
        entityType,
        batchIndex: i,
        rows: batches[i],
      };
      await this.batchQueue.add(jobName, batchData);
    }
  }
}
