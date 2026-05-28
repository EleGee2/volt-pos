import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { CronJob, QueueName } from './constants';

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue(QueueName.Cron)
    private readonly cronQueue: Queue<any, any, CronJob>,
  ) {}
  private logger = new Logger(QueueService.name);

  get cron() {
    return this.cronQueue;
  }
}
