import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { CronService } from './cron/cron.service';
import { getAppType } from '@common/utils/env';

async function bootstrap() {
  const appType = getAppType();
  console.info(`running as ${appType}`);

  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });

  app.useLogger(app.get(Logger));

  const cron = app.get(CronService);

  await cron.setUpJobs();
}

bootstrap().catch(console.error);
