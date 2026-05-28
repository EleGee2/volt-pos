import { applyDecorators } from '@nestjs/common';
import { QueueName } from './constants';
import { Processor } from '@nestjs/bullmq';
import { canProcessJobs, getAppType } from '@common/utils/env';

export function QueueWorker(queue: QueueName, options?: { concurrency?: number }) {
  const appType = getAppType();
  if (canProcessJobs(appType)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return applyDecorators(options ? (Processor as any)(queue, options) : Processor(queue));
  } else {
    return applyDecorators();
  }
}
