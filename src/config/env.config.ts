import { ConfigModuleOptions } from '@nestjs/config';
import * as Joi from 'joi';
import { StringValue } from 'ms';
import { REDIS_URL_RE } from './bull.config';

export enum AppEnv {
  Local = 'local',
  Staging = 'staging',
  PreProduction = 'pre-production',
  Production = 'production',
}

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  appEnv: AppEnv;
  database: { url: string };
  queue: { redis: { url: string } };
  cache: { redis: { url: string } };
  cron: { init: string };
  jwt: { secret: string; expiry: StringValue };
  aws: {
    s3: {
      bucket: string;
      region: string;
      accessKeyId: string;
      secretAccessKey: string;
    };
  };
  logging: { level: string; requestLoggerEnabled: boolean };
  throttling: { ttl: number; limit: number };
}

const config = (): EnvConfig => ({
  port: +process.env.PORT!,
  nodeEnv: process.env.NODE_ENV!,
  appEnv: process.env.APP_ENV! as AppEnv,
  database: { url: process.env.DATABASE_URL! },
  queue: { redis: { url: process.env.QUEUE_REDIS_URL! } },
  cache: { redis: { url: process.env.CACHE_REDIS_URL! } },
  cron: { init: process.env.CRON_INIT! },
  jwt: {
    secret: process.env.JWT_SECRET!,
    expiry: process.env.JWT_EXPIRY! as StringValue,
  },
  aws: {
    s3: {
      bucket: process.env.AWS_S3_BUCKET!,
      region: process.env.AWS_REGION!,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  },
  logging: {
    level: process.env.LOGGING_LEVEL!,
    requestLoggerEnabled: Boolean(+process.env.LOGGING_REQUEST_LOGGER_ENABLED!),
  },
  throttling: {
    ttl: +process.env.THROTTLING_TTL!,
    limit: +process.env.THROTTLING_LIMIT!,
  },
});

const configSchema = Joi.object({
  PORT: Joi.string().default('3000'),
  NODE_ENV: Joi.string().default('development'),
  APP_ENV: Joi.string()
    .valid(...Object.values(AppEnv))
    .required(),
  DATABASE_URL: Joi.string().required(),
  QUEUE_REDIS_URL: Joi.string().regex(REDIS_URL_RE).default('redis://localhost:6379/0'),
  CACHE_REDIS_URL: Joi.string().regex(REDIS_URL_RE).default('redis://localhost:6379/1'),
  CRON_INIT: Joi.string().default('0 0 * * *'),
  JWT_SECRET: Joi.string().default('changeme-jwt-secret'),
  JWT_EXPIRY: Joi.string().default('15m'),
  AWS_S3_BUCKET: Joi.string().allow('').default(''),
  AWS_REGION: Joi.string().default('eu-west-1'),
  AWS_ACCESS_KEY_ID: Joi.string().allow('').default(''),
  AWS_SECRET_ACCESS_KEY: Joi.string().allow('').default(''),
  LOGGING_LEVEL: Joi.string().default('info'),
  LOGGING_REQUEST_LOGGER_ENABLED: Joi.string().allow('0', '1').default('1'),
  THROTTLING_TTL: Joi.string().default('10'),
  THROTTLING_LIMIT: Joi.string().default('100'),
});

export const configModuleOpts: ConfigModuleOptions = {
  cache: true,
  isGlobal: true,
  load: [config],
  validationSchema: configSchema,
};
