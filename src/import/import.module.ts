import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '../queue/constants';
import { ImportService } from './import.service';
import { ImportController } from './import.controller';
import { ImportWorker } from './import.worker';
import { ImportBatchWorker } from './import-batch.worker';
import { ProductImportHandler } from './handlers/product.handler';
import { InventoryImportHandler } from './handlers/inventory.handler';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueName.Import,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnFail: false,
      },
    }),
    BullModule.registerQueue({
      name: QueueName.ImportBatch,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true,
      },
    }),
  ],
  controllers: [ImportController],
  providers: [ImportService, ImportWorker, ImportBatchWorker, ProductImportHandler, InventoryImportHandler],
})
export class ImportModule {}
