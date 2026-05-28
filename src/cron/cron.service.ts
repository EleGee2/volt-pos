import { EnvConfig } from '@config/env.config';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CronJob } from '@src/queue/constants';
import { QueueService } from '@src/queue/queue.service';

@Injectable()
export class CronService {
  constructor(
    private readonly queue: QueueService,
    private readonly config: ConfigService<EnvConfig>,
  ) {}
  private logger = new Logger(CronService.name);

  async setUpJobs() {
    this.logger.log('refreshing crons');
    await this.cleanUpRepeatableJobs();
    await this.addRepeatableJobs();
    const jobs = await this.queue.cron.getJobSchedulers();
    this.logger.log(jobs, 'crons refreshed');
  }

  private async cleanUpRepeatableJobs() {
    const existingJobs = await this.queue.cron.getJobSchedulers();
    await Promise.all(existingJobs.map((job) => this.queue.cron.removeJobScheduler(job.key)));
  }

  private async addRepeatableJobs() {
    const cronConfig = this.config.get('cron', { infer: true })!;

    await Promise.all([
      this.queue.cron.add(CronJob.Init, null, {
        repeat: { pattern: cronConfig.init, utc: true },
      }),
    ]);
  }
}
