import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '../queue/constants';
import { DownloadService } from './download.service';
import { DownloadController } from './download.controller';
import { DownloadWorker } from './download.worker';
import { ProductExportHandler } from './handlers/product.handler';
import { CustomerExportHandler } from './handlers/customer.handler';
import { CacheModule } from '@src/cache/cache.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueName.Download,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnFail: false,
      },
    }),
    CacheModule
  ],
  controllers: [DownloadController],
  providers: [
    DownloadService,
    DownloadWorker,
    ProductExportHandler,
    CustomerExportHandler,
  ],
})
export class DownloadModule {}
