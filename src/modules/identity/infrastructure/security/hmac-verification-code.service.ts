import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import type { VerificationCodeService } from '../../application/ports/verification-code.service.port.js';
import { EMAIL_VERIFICATION_POLICY } from '../../domain/email-verification.policy.js';

const CODE_UPPER_BOUND = 10 ** EMAIL_VERIFICATION_POLICY.codeLength;

@Injectable()
export class HmacVerificationCodeService implements VerificationCodeService {
  private readonly secret: string;
  private readonly fixedCode: string | undefined;

  private readonly logger = new Logger(HmacVerificationCodeService.name);

  constructor(config: ConfigService<Env, true>) {
    this.secret = config.get('JWT_ACCESS_SECRET', { infer: true });
    const fixedCode = config.get('EMAIL_VERIFICATION_FIXED_CODE', { infer: true });
    const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';
    if (fixedCode && isProduction) {
      this.logger.warn(
        'EMAIL_VERIFICATION_FIXED_CODE is ignored in production; random codes are issued',
      );
    }
    this.fixedCode = isProduction ? undefined : fixedCode;
  }

  generate(): string {
    return this.fixedCode ?? this.randomCode();
  }

  private randomCode(): string {
    return randomInt(0, CODE_UPPER_BOUND)
      .toString()
      .padStart(EMAIL_VERIFICATION_POLICY.codeLength, '0');
  }

  hash(userId: string, code: string): string {
    return createHmac('sha256', this.secret).update(`${userId}:${code}`).digest('hex');
  }

  matches(userId: string, code: string, codeHash: string): boolean {
    const candidate = Buffer.from(this.hash(userId, code), 'hex');
    const expected = Buffer.from(codeHash, 'hex');
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  }
}
