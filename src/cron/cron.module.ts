import { Module } from '@nestjs/common';
import { CronWorker } from './cron.worker';
import { CronService } from './cron.service';

@Module({
  providers: [CronWorker, CronService],
})
export class CronModule {}
