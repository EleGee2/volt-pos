import { ConfigService } from '@nestjs/config';
import { IncomingMessage, ServerResponse } from 'http';
import { LoggerModuleAsyncParams, Params } from 'nestjs-pino';
import { redactOptions, SerializedRequest, SerializedResponse } from 'pino';
import { Options } from 'pino-http';
import { randomUUID } from 'node:crypto';
import { EnvConfig } from './env.config';

const extractPath = (url: string): string => {
  const match = url.match(/^[^?#]+/);
  return match ? match[0] : '';
};

const getReqLogMsg = (req: IncomingMessage) => `${req.method} ${extractPath(req.url!)}`;

const serializers = {
  req: (req: SerializedRequest & { query: Record<string, string> }) => {
    const headers = req.headers || {};
    return {
      id: req.id,
      remoteAddress: req.remoteAddress,
      method: req.method,
      path: extractPath(req.url),
      url: req.url,
      headers: {
        host: headers.host,
        userAgent: headers['user-agent'],
        accept: headers.accept,
        origin: headers.origin,
      },
      query: req.query,
    };
  },
  res: (res: SerializedResponse) => ({
    statusCode: res.statusCode,
    contentLength: Number(res?.headers['content-length']),
  }),
};

const generateRequestId = (req: IncomingMessage, res: ServerResponse<IncomingMessage>) => {
  const existingID = req.id ?? req.headers['x-request-id'];
  if (existingID) return existingID;
  const id = randomUUID();
  res.setHeader('X-Request-Id', id);
  return id;
};

const redactionOpts: redactOptions = {
  paths: [
    'req.headers.authorization',
    'req.headers.Authorization',
    'req.headers["x-api-key"]',
  ],
  censor: '***MASKED***',
};

const customLogLevel: Options['customLogLevel'] = (_, res, err) => {
  if (res.statusCode >= 400 && res.statusCode < 500) return 'warn';
  if (res.statusCode >= 500 || err) return 'error';
  return 'info';
};

const getPinoConfig = (config: ConfigService<EnvConfig>): Params => {
  const { level, requestLoggerEnabled } = config.get('logging', { infer: true })!;

  return {
    pinoHttp: {
      level,
      formatters: { level: (label) => ({ level: label }) },
      redact: redactionOpts,
      customLogLevel,
      customSuccessMessage: getReqLogMsg,
      customErrorMessage: getReqLogMsg,
      autoLogging: requestLoggerEnabled,
      serializers,
      genReqId: generateRequestId,
      quietReqLogger: true,
      customAttributeKeys: { reqId: 'requestId' },
    },
  };
};

export const loggerModuleOpts: LoggerModuleAsyncParams = {
  inject: [ConfigService],
  useFactory: (c: ConfigService<EnvConfig>) => getPinoConfig(c),
};
