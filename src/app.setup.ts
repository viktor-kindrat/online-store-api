import {
  type INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

const DEFAULT_BODY_LIMIT = '256kb';
const REQUEST_ID_HEADER = 'x-request-id';
const TRUSTED_PROXY_SUBNETS = 'loopback, linklocal, uniquelocal';
const CLIENT_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;
const API_CONTENT_SECURITY_POLICY = {
  useDefaults: false,
  directives: {
    defaultSrc: ["'none'"],
    frameAncestors: ["'none'"],
    baseUri: ["'none'"],
    formAction: ["'none'"],
  },
};

function securityHeaders(): ReturnType<typeof helmet> {
  const isProduction = process.env.NODE_ENV === 'production';
  return helmet({
    contentSecurityPolicy: isProduction ? API_CONTENT_SECURITY_POLICY : false,
    crossOriginResourcePolicy: { policy: 'same-site' },
    strictTransportSecurity: isProduction,
  });
}

export function configureApp(app: INestApplication): void {
  const bodyLimit = process.env.BODY_LIMIT ?? DEFAULT_BODY_LIMIT;
  const server = app.getHttpAdapter().getInstance() as express.Express;
  server.set('trust proxy', TRUSTED_PROXY_SUBNETS);
  server.disable('x-powered-by');
  app.use(securityHeaders());
  app.use(cookieParser());
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  });

  const isWebhook = (request: Request): boolean =>
    request.path.startsWith('/api/v1/webhooks/payments');

  app.use(
    '/api/v1/webhooks/payments',
    express.text({ type: () => true, limit: bodyLimit }),
    (request: Request, _response: Response, next: NextFunction) => {
      const raw = typeof request.body === 'string' ? request.body : '';
      let parsed: unknown = {};
      if (raw.length > 0) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          try {
            const firstKey = [...new URLSearchParams(raw).keys()][0] ?? '';
            parsed = firstKey.length > 0 ? JSON.parse(firstKey) : {};
          } catch {
            parsed = {};
          }
        }
      }
      request.body = parsed;
      next();
    },
  );

  const jsonParser = express.json({ limit: bodyLimit });
  const urlencodedParser = express.urlencoded({ extended: true, limit: bodyLimit });
  app.use((request: Request, response: Response, next: NextFunction) =>
    isWebhook(request) ? next() : jsonParser(request, response, next),
  );
  app.use((request: Request, response: Response, next: NextFunction) =>
    isWebhook(request) ? next() : urlencodedParser(request, response, next),
  );
  app.use((request: Request, response: Response, next: NextFunction) => {
    const header = request.headers[REQUEST_ID_HEADER];
    const requestId =
      typeof header === 'string' && CLIENT_REQUEST_ID_PATTERN.test(header)
        ? header
        : randomUUID();
    Object.assign(request, { id: requestId });
    response.setHeader('X-Request-Id', requestId);
    next();
  });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
}
