import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { HmacVerificationCodeService } from './hmac-verification-code.service.js';

function service(overrides: Partial<Env> = {}): HmacVerificationCodeService {
  return new HmacVerificationCodeService(
    new ConfigService<Env, true>({ JWT_ACCESS_SECRET: 'secret', ...overrides }),
  );
}

describe('HmacVerificationCodeService', () => {
  it('generates a random six-digit code by default', () => {
    expect(service().generate()).toMatch(/^\d{6}$/);
  });

  it('uses the configured fixed code while delivery is unavailable', () => {
    expect(service({ EMAIL_VERIFICATION_FIXED_CODE: '111111' }).generate()).toBe('111111');
  });

  it('never issues the fixed code in production', () => {
    const codes = service({
      NODE_ENV: 'production',
      EMAIL_VERIFICATION_FIXED_CODE: '111111',
    });

    expect(codes.generate()).toMatch(/^\d{6}$/);
    expect(new Set(Array.from({ length: 20 }, () => codes.generate())).size).toBeGreaterThan(1);
  });

  it('matches only the code it hashed for that user', () => {
    const codes = service();
    const codeHash = codes.hash('user-1', '123456');

    expect(codes.matches('user-1', '123456', codeHash)).toBe(true);
    expect(codes.matches('user-1', '654321', codeHash)).toBe(false);
    expect(codes.matches('user-2', '123456', codeHash)).toBe(false);
  });
});
