import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHash } from 'node:crypto';
import {
  type Observable,
  catchError,
  from,
  mergeMap,
  of,
  throwError,
} from 'rxjs';
import { IdempotencyConflictError } from './idempotency-conflict.error.js';
import { IdempotencyRequestInProgressError } from './idempotency-in-progress.error.js';
import {
  IDEMPOTENCY_STORE,
  type IdempotencyStore,
} from './idempotency.store.js';

const IDEMPOTENCY_HEADER = 'idempotency-key';
const MAX_KEY_LENGTH = 255;
const STALE_CLAIM_MS = 60_000;
const HTTP_OK_MIN = 200;
const HTTP_OK_MAX = 300;

type RequestWithUser = Request & { user?: { id: string } };

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(
    @Inject(IDEMPOTENCY_STORE) private readonly store: IdempotencyStore,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const headerValue = request.headers[IDEMPOTENCY_HEADER];
    const key = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    const owner = request.user;
    if (!key || key.length > MAX_KEY_LENGTH || !owner) {
      return next.handle();
    }

    const requestFingerprint = this.fingerprint(request);
    const claim = await this.store.claim(
      { key, ownerId: owner.id, requestFingerprint },
      new Date(Date.now() - STALE_CLAIM_MS),
    );

    if (claim.outcome === 'completed') {
      if (claim.response.requestFingerprint !== requestFingerprint) {
        throw new IdempotencyConflictError();
      }
      http.getResponse<Response>().status(claim.response.responseStatus);
      return of(claim.response.responseBody);
    }
    if (claim.outcome === 'in_progress') {
      throw claim.requestFingerprint === requestFingerprint
        ? new IdempotencyRequestInProgressError()
        : new IdempotencyConflictError();
    }

    return next.handle().pipe(
      mergeMap(async (body: unknown) => {
        const status = http.getResponse<Response>().statusCode;
        if (status >= HTTP_OK_MIN && status < HTTP_OK_MAX) {
          await this.store
            .complete(key, owner.id, status, body)
            .catch((error: unknown) => {
              this.logger.error(
                `Could not store the response for idempotency key ${key}`,
                error instanceof Error ? error.stack : String(error),
              );
            });
        } else {
          await this.store.release(key, owner.id);
        }
        return body;
      }),
      catchError((error: unknown) =>
        from(this.store.release(key, owner.id)).pipe(
          mergeMap(() => throwError(() => error)),
        ),
      ),
    );
  }

  private fingerprint(request: RequestWithUser): string {
    const payload = `${request.method}\n${request.originalUrl}\n${JSON.stringify(
      (request.body as unknown) ?? {},
    )}`;
    return createHash('sha256').update(payload).digest('hex');
  }
}
