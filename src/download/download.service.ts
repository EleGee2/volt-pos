import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { DownloadJob, QueueName } from '../queue/constants';
import { DownloadJobData, ExportEntityType, ExportFilters } from './types';

const STATUS_TTL = 86400;

@Injectable()
export class DownloadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    @InjectQueue(QueueName.Download) private readonly downloadQueue: Queue,
  ) {}

  async queueDownload(
    organizationId: string,
    requestedById: string,
    entityType: ExportEntityType,
    filters: ExportFilters,
    columns: string[],
  ): Promise<{ downloadId: string }> {
    const record = await this.prisma.download.create({
      data: { organizationId, requestedById, entityType, filters, columns },
    });

    const jobName: Record<ExportEntityType, DownloadJob> = {
      product: DownloadJob.ExportProduct,
      customer: DownloadJob.ExportCustomer,
    };

    const data: DownloadJobData = {
      downloadId: record.id,
      organizationId,
      requestedById,
      entityType,
      filters,
      columns,
    };

    await this.downloadQueue.add(jobName[entityType], data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnFail: false,
    });

    await this.cache.set(
      `download:status:${record.id}`,
      { status: 'PENDING', processedRows: 0, totalRows: 0 },
      STATUS_TTL,
    );

    return { downloadId: record.id };
  }

  async getDownload(downloadId: string, organizationId: string) {
    const cached = await this.cache.get<object>(`download:status:${downloadId}`);
    if (cached) return cached;

    const record = await this.prisma.download.findFirst({
      where: { id: downloadId, organizationId },
    });
    if (!record) throw new NotFoundException('Download not found');
    return record;
  }

  async getFullDownload(downloadId: string, organizationId: string) {
    const record = await this.prisma.download.findFirst({
      where: { id: downloadId, organizationId },
    });
    if (!record) throw new NotFoundException('Download not found');
    return record;
  }

  async listDownloads(
    organizationId: string,
    entityType: string | undefined,
    page: number,
    limit: number,
  ) {
    const skip = (page - 1) * limit;
    const where = { organizationId, ...(entityType ? { entityType } : {}) };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.download.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.download.count({ where }),
    ]);

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }
}
