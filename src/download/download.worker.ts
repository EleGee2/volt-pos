import { Logger } from '@nestjs/common';
import { WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { stringify } from 'csv-stringify';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { S3Service } from '../s3/s3.service';
import { QueueName, DownloadJob } from '../queue/constants';
import { QueueWorker } from '../queue/decorator';
import { ProductExportHandler } from './handlers/product.handler';
import { CustomerExportHandler } from './handlers/customer.handler';
import { DownloadJobData, ExportEntityType, IExportHandler } from './types';

const STATUS_TTL = 86400; // 24h

@QueueWorker(QueueName.Download, { concurrency: 2 })
export class DownloadWorker extends WorkerHost {
  private readonly logger = new Logger(DownloadWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly s3: S3Service,
    private readonly productHandler: ProductExportHandler,
    private readonly customerHandler: CustomerExportHandler,
  ) {
    super();
  }

  async process(job: Job<DownloadJobData>): Promise<void> {
    switch (job.name) {
      case DownloadJob.ExportProduct:
        return this.runExport(job.data, this.productHandler);
      case DownloadJob.ExportCustomer:
        return this.runExport(job.data, this.customerHandler);
      default:
        this.logger.warn(`No handler for download job: ${job.name}`);
    }
  }

  private async runExport(data: DownloadJobData, handler: IExportHandler): Promise<void> {
    const { downloadId, organizationId, filters, columns } = data;

    try {
      // 1. Mark PROCESSING
      await this.updateStatus(downloadId, { status: 'PROCESSING', processedRows: 0, totalRows: 0 });

      // 2. Count total rows
      const totalRows = await handler.count(organizationId, filters);
      await this.prisma.download.update({
        where: { id: downloadId },
        data: { status: 'PROCESSING', totalRows },
      });
      await this.updateStatus(downloadId, { status: 'PROCESSING', processedRows: 0, totalRows });

      // 3. Resolve effective columns
      const allColumns = handler.getAllColumns();
      const effectiveColumns =
        columns.length > 0 ? columns.filter((c) => allColumns.includes(c)) : allColumns;

      // 4. Create S3 upload stream
      const fileKey = `exports/${organizationId}/${downloadId}.csv`;
      const { passThrough, upload } = this.s3.createUploadStream(fileKey);

      // 5. Wire CSV stringifier → S3 stream
      const csvStringifier = stringify({ header: true, columns: effectiveColumns });
      csvStringifier.pipe(passThrough);

      // 6. Cursor-based streaming loop
      let cursor: string | undefined;
      let processedRows = 0;
      const PROGRESS_INTERVAL = 500;

      do {
        const { rows, nextCursor } = await handler.queryPage(organizationId, filters, cursor);

        for (const row of rows) {
          const picked: Record<string, string> = {};
          for (const col of effectiveColumns) picked[col] = row[col] ?? '';
          csvStringifier.write(picked);
        }

        processedRows += rows.length;
        cursor = nextCursor;

        if (processedRows % PROGRESS_INTERVAL === 0 || !cursor) {
          await this.prisma.download.update({
            where: { id: downloadId },
            data: { processedRows },
          });
          await this.updateStatus(downloadId, { status: 'PROCESSING', processedRows, totalRows });
        }
      } while (cursor);

      // 7. Close CSV stream → S3 multipart upload completes
      csvStringifier.end();
      await upload.done();

      // 8. Generate pre-signed URL valid 24h
      const fileUrl = await this.s3.getPresignedUrl(fileKey);
      const expiresAt = new Date(Date.now() + STATUS_TTL * 1000);

      // 9. Mark COMPLETED
      await this.prisma.download.update({
        where: { id: downloadId },
        data: { status: 'COMPLETED', fileKey, fileUrl, expiresAt, completedAt: new Date(), processedRows },
      });
      await this.updateStatus(downloadId, {
        status: 'COMPLETED',
        processedRows,
        totalRows,
        fileUrl,
      });
    } catch (err: any) {
      this.logger.error(`Export ${downloadId} failed: ${err?.message}`, err?.stack);
      const errorMessage = err?.message ?? 'Unknown error';
      await this.prisma.download.update({
        where: { id: downloadId },
        data: { status: 'FAILED', errorMessage },
      });
      await this.updateStatus(downloadId, {
        status: 'FAILED',
        processedRows: 0,
        totalRows: 0,
        errorMessage,
      });
      throw err;
    }
  }

  private async updateStatus(
    downloadId: string,
    payload: {
      status: string;
      processedRows: number;
      totalRows: number;
      fileUrl?: string;
      errorMessage?: string;
    },
  ) {
    await this.cache.set(
      `download:status:${downloadId}`,
      payload,
      STATUS_TTL,
    );
  }
}
