import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { UnknownPaymentProviderError } from '../../domain/errors/unknown-payment-provider.error.js';
import { DefaultPaymentProviderFactory } from './default-payment-provider.factory.js';

function configWith(values: Partial<Env>): ConfigService<Env, true> {
  const defaults: Partial<Env> = {
    WAYFORPAY_MERCHANT_ACCOUNT: 'merchant',
    WAYFORPAY_SECRET_KEY: 'secret',
    WAYFORPAY_DOMAIN: 'shop.example.com',
    PUBLIC_API_URL: 'https://api.example.com',
    WEB_PUBLIC_URL: 'https://shop.example.com',
  };
  const merged = { ...defaults, ...values } as Record<string, unknown>;
  return {
    get: (key: string): unknown => merged[key],
  } as unknown as ConfigService<Env, true>;
}

describe('DefaultPaymentProviderFactory', () => {
  it('always resolves the real wayforpay provider', () => {
    const factory = new DefaultPaymentProviderFactory(
      configWith({ NODE_ENV: 'production' }),
    );
    expect(factory.create('wayforpay').name).toBe('wayforpay');
  });

  it('does not expose the mock provider in production', () => {
    const factory = new DefaultPaymentProviderFactory(
      configWith({ NODE_ENV: 'production' }),
    );
    expect(() => factory.create('mock')).toThrow(UnknownPaymentProviderError);
    expect(() => factory.create('sandbox')).toThrow(UnknownPaymentProviderError);
  });

  it('throws on an unknown provider instead of falling back to mock', () => {
    const factory = new DefaultPaymentProviderFactory(
      configWith({ NODE_ENV: 'production' }),
    );
    expect(() => factory.create('whatever')).toThrow(UnknownPaymentProviderError);
    expect(() => factory.create('__proto__')).toThrow(UnknownPaymentProviderError);
  });

  it('exposes the mock provider outside production', () => {
    const factory = new DefaultPaymentProviderFactory(
      configWith({ NODE_ENV: 'development' }),
    );
    expect(factory.create('mock').name).toBe('mock');
    expect(factory.create('sandbox').name).toBe('mock');
  });
});
