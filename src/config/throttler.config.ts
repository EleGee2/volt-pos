import { ConfigService } from '@nestjs/config';
import { ThrottlerAsyncOptions, ThrottlerGuard, ThrottlerModuleOptions } from '@nestjs/throttler';
import { Provider } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EnvConfig } from './env.config';

const getThrottlerConfig = (config: ConfigService<EnvConfig>): ThrottlerModuleOptions => {
  const { ttl, limit } = config.get('throttling', { infer: true })!;
  return [{ ttl: ttl * 1000, limit }];
};

export const throttlerModuleOpts: ThrottlerAsyncOptions = {
  inject: [ConfigService],
  useFactory: (c: ConfigService<EnvConfig>) => getThrottlerConfig(c),
};

export const appThrottlerProvider: Provider = {
  provide: APP_GUARD,
  useClass: ThrottlerGuard,
};
