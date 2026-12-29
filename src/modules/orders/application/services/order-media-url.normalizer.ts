import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../infrastructure/config/env.schema.js';

function originOf(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

@Injectable()
export class OrderMediaUrlNormalizer {
  private readonly origin: string | undefined;

  constructor(config: ConfigService<Env, true>) {
    this.origin = originOf(config.get('MEDIA_PUBLIC_BASE_URL', { infer: true }));
  }

  resolve(imageUrl: string | null): string | null {
    if (!imageUrl || !this.origin) {
      return imageUrl;
    }
    let parsed: URL;
    try {
      parsed = new URL(imageUrl);
    } catch {
      return imageUrl;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return imageUrl;
    }
    return `${this.origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
  }
}
