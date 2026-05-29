import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJob, QueueName } from '../queue/constants';
import { EnvConfig } from '../config/env.config';
import { ImportEntityType, QuantityMode, ChunkerJobData } from './types';

@Injectable()
export class ImportService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QueueName.Import) private readonly importQueue: Queue,
    private readonly config: ConfigService<EnvConfig>,
  ) {}

  async queueImport(
    organizationId: string,
    requestedById: string,
    entityType: ImportEntityType,
    fileUrl: string,
    quantityMode: QuantityMode = 'set',
  ) {
    const allowedBucket = this.config.get('aws', { infer: true })!.s3.importBucket;
    if (allowedBucket) {
      const host = new URL(fileUrl).hostname;
      if (host !== allowedBucket) {
        throw new BadRequestException('File URL must be from the configured S3 bucket');
      }
    }

    const record = await this.prisma.importJob.create({
      data: { organizationId, requestedById, entityType, fileUrl, quantityMode },
    });

    const jobName: Record<ImportEntityType, ImportJob> = {
      product: ImportJob.ImportProduct,
    };

    const data: ChunkerJobData = {
      importJobId: record.id,
      organizationId,
      requestedById,
      entityType,
      fileUrl,
      quantityMode,
    };

    await this.importQueue.add(jobName[entityType], data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnFail: false,
    });

    return { jobId: record.id };
  }

  async getJob(jobId: string, organizationId: string) {
    const job = await this.prisma.importJob.findFirst({
      where: { id: jobId, organizationId },
    });
    if (!job) throw new NotFoundException('Import job not found');
    return job;
  }

  async listJobs(
    organizationId: string,
    entityType: string | undefined,
    page: number,
    limit: number,
  ) {
    const skip = (page - 1) * limit;
    const where = { organizationId, ...(entityType ? { entityType } : {}) };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.importJob.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.importJob.count({ where }),
    ]);

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  async getJobErrors(jobId: string, organizationId: string, page: number, limit: number) {
    await this.getJob(jobId, organizationId);

    const skip = (page - 1) * limit;
    const where = { jobId };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.importJobError.findMany({ where, skip, take: limit, orderBy: { row: 'asc' } }),
      this.prisma.importJobError.count({ where }),
    ]);

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }
}
