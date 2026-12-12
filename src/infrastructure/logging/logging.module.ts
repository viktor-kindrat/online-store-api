import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IncomingMessage } from 'node:http';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import type { Env } from '../config/env.schema.js';

type RequestWithId = IncomingMessage & { id?: unknown };

const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
];

function requestIdOf(request: RequestWithId): string {
  return typeof request.id === 'string' ? request.id : randomUUID();
}

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          genReqId: requestIdOf,
          redact: { paths: REDACTED_PATHS, censor: '[redacted]' },
          customLogLevel: (_request, response, error) => {
            if (error || response.statusCode >= 500) {
              return 'error';
            }
            return response.statusCode >= 400 ? 'warn' : 'info';
          },
        },
      }),
    }),
  ],
})
export class LoggingModule {}
