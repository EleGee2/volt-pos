import { WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QueueWorker } from '../queue/decorator';
import { CronJob, QueueName } from '../queue/constants';
import { QueueService } from '../queue/queue.service';
import { Logger } from '@nestjs/common';

@QueueWorker(QueueName.Cron)
export class CronWorker extends WorkerHost {
  constructor(
    private readonly queue: QueueService,
  ) {
    super();
  }

  private logger = new Logger(CronWorker.name);

  async process(job: Job<unknown, unknown, CronJob>) {
    this.logger.log(job.toJSON(), 'processing cron job');
    switch (job.name) {
      case CronJob.Init:
        return this.handleInit();
      default:
        return this.logger.warn(job, 'no handler for passed cron job');
    }
  }

  private handleInit() {}
}
