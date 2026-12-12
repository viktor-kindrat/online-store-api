import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import type { AuthTokens } from '../../application/ports/token-service.port.js';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from './cookie.constants.js';

const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const CSRF_TOKEN_BYTES = 32;

type CookieJar = Record<string, string | undefined> | undefined;

@Injectable()
export class AuthCookieWriter {
  constructor(private readonly config: ConfigService<Env, true>) {}

  writeSession(response: Response, tokens: AuthTokens): void {
    response.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
      ...this.baseOptions(),
      httpOnly: true,
      maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    response.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
      ...this.baseOptions(),
      httpOnly: true,
      maxAge: this.refreshMaxAgeMs(),
    });
    this.writeCsrf(response, this.generateCsrfToken());
  }

  clearSession(response: Response): void {
    response.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });
    response.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });
    response.clearCookie(CSRF_TOKEN_COOKIE, { path: '/' });
  }

  ensureCsrf(request: Request, response: Response): string {
    const existing = this.read(request, CSRF_TOKEN_COOKIE);
    if (existing) {
      return existing;
    }
    const token = this.generateCsrfToken();
    this.writeCsrf(response, token);
    return token;
  }

  readRefreshToken(request: Request): string | undefined {
    return this.read(request, REFRESH_TOKEN_COOKIE);
  }

  private writeCsrf(response: Response, token: string): void {
    response.cookie(CSRF_TOKEN_COOKIE, token, {
      ...this.baseOptions(),
      httpOnly: false,
      maxAge: this.refreshMaxAgeMs(),
    });
  }

  private read(request: Request, name: string): string | undefined {
    return (request.cookies as CookieJar)?.[name];
  }

  private generateCsrfToken(): string {
    return randomBytes(CSRF_TOKEN_BYTES).toString('hex');
  }

  private refreshMaxAgeMs(): number {
    return this.config.get('REFRESH_TTL_DAYS', { infer: true }) * MILLISECONDS_PER_DAY;
  }

  private baseOptions(): CookieOptions {
    return {
      secure: this.config.get('NODE_ENV', { infer: true }) === 'production',
      sameSite: 'lax',
      path: '/',
    };
  }
}
