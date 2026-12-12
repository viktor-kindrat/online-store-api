import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Env } from '../../../../../infrastructure/config/env.schema.js';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_HEADER,
  CSRF_TOKEN_COOKIE,
} from '../cookie.constants.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const AUTH_PATH_PREFIX = '/api/v1/auth/';

type CsrfRequest = Request & {
  cookies?: Record<string, string | undefined>;
};

@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly allowedOrigins: ReadonlySet<string>;

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService<Env, true>,
  ) {
    this.allowedOrigins = new Set(
      config
        .get('CORS_ORIGIN', { infer: true })
        .split(',')
        .map((origin) => origin.trim()),
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<CsrfRequest>();
    if (SAFE_METHODS.has(request.method)) {
      return true;
    }
    this.assertTrustedOriginForAuth(request);
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    const cookies = request.cookies ?? {};
    if (!cookies[ACCESS_TOKEN_COOKIE]) {
      return true;
    }
    const cookieToken = cookies[CSRF_TOKEN_COOKIE];
    const headerToken = request.headers[CSRF_HEADER];
    if (
      !cookieToken ||
      typeof headerToken !== 'string' ||
      headerToken !== cookieToken
    ) {
      throw new ForbiddenException('Invalid CSRF token');
    }
    return true;
  }

  private assertTrustedOriginForAuth(request: CsrfRequest): void {
    const origin = request.headers.origin;
    if (
      request.path.startsWith(AUTH_PATH_PREFIX) &&
      origin !== undefined &&
      !this.allowedOrigins.has(origin)
    ) {
      throw new ForbiddenException('Untrusted origin');
    }
  }
}
