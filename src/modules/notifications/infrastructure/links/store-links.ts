import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../infrastructure/config/env.schema.js';

const VERIFY_EMAIL_PATH = '/verify-email';
const ORDERS_PATH = '/orders';
const LOGO_PATH = '/logo.png';

@Injectable()
export class StoreLinks {
  readonly home: string;

  constructor(config: ConfigService<Env, true>) {
    this.home = config
      .get('WEB_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');
  }

  get orders(): string {
    return `${this.home}${ORDERS_PATH}`;
  }

  get logo(): string {
    return `${this.home}${LOGO_PATH}`;
  }

  verifyEmail(email: string): string {
    return this.to(VERIFY_EMAIL_PATH, { email });
  }

  private to(path: string, query: Record<string, string>): string {
    const url = new URL(path, `${this.home}/`);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
    return url.toString();
  }
}
