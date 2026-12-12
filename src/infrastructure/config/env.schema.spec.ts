import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.schema.js';

const BASE = {
  DATABASE_HOST: 'localhost',
  DATABASE_USER: 'store',
  DATABASE_PASSWORD: 'secret',
  DATABASE_NAME: 'store',
  JWT_ACCESS_SECRET: 'a-sufficiently-long-secret',
};

const WAYFORPAY = {
  PAYMENT_PROVIDER: 'wayforpay',
  WAYFORPAY_MERCHANT_ACCOUNT: 'merchant',
  WAYFORPAY_SECRET_KEY: 'merchant-secret',
  WAYFORPAY_DOMAIN: 'shop.example.com',
};

describe('validateEnv', () => {
  it('accepts the mock provider without WayForPay settings', () => {
    expect(() => validateEnv(BASE)).not.toThrow();
  });

  it('accepts a fully configured WayForPay setup in production', () => {
    expect(() =>
      validateEnv({ ...BASE, ...WAYFORPAY, NODE_ENV: 'production' }),
    ).not.toThrow();
  });

  it('refuses WayForPay without a secret key', () => {
    expect(() =>
      validateEnv({ ...BASE, ...WAYFORPAY, WAYFORPAY_SECRET_KEY: '' }),
    ).toThrow(/WAYFORPAY_SECRET_KEY/);
  });
});
