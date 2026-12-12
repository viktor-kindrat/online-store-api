import { EMAIL_VERIFICATION_POLICY as POLICY } from '../email-verification.policy.js';
import { VerificationAttemptsExceededError } from '../errors/verification-attempts-exceeded.error.js';
import { VerificationCodeExpiredError } from '../errors/verification-code-expired.error.js';
import { VerificationCodeThrottledError } from '../errors/verification-code-throttled.error.js';

export class EmailVerificationChallenge {
  constructor(
    public readonly userId: string,
    public readonly codeHash: string,
    public readonly expiresAt: Date,
    public readonly failedAttempts: number,
    public readonly lastSentAt: Date,
    public readonly windowStartedAt: Date,
    public readonly sendsInWindow: number,
  ) {}

  static issue(userId: string, codeHash: string, now: Date): EmailVerificationChallenge {
    return new EmailVerificationChallenge(
      userId,
      codeHash,
      new Date(now.getTime() + POLICY.codeTtlMs),
      0,
      now,
      now,
      1,
    );
  }

  reissue(codeHash: string, now: Date): EmailVerificationChallenge {
    this.assertCanResend(now);
    const windowExpired = this.windowEndsAt().getTime() <= now.getTime();
    return new EmailVerificationChallenge(
      this.userId,
      codeHash,
      new Date(now.getTime() + POLICY.codeTtlMs),
      0,
      now,
      windowExpired ? now : this.windowStartedAt,
      windowExpired ? 1 : this.sendsInWindow + 1,
    );
  }

  resendAvailableAt(): Date {
    const afterCooldown = new Date(this.lastSentAt.getTime() + POLICY.resendCooldownMs);
    if (this.sendsInWindow < POLICY.maxSendsPerWindow) {
      return afterCooldown;
    }
    const windowEnd = this.windowEndsAt();
    return windowEnd > afterCooldown ? windowEnd : afterCooldown;
  }

  assertCanBeConfirmed(now: Date): void {
    if (this.failedAttempts >= POLICY.maxFailedAttempts) {
      throw new VerificationAttemptsExceededError();
    }
    if (this.expiresAt.getTime() <= now.getTime()) {
      throw new VerificationCodeExpiredError();
    }
  }

  withFailedAttempt(): EmailVerificationChallenge {
    return new EmailVerificationChallenge(
      this.userId,
      this.codeHash,
      this.expiresAt,
      this.failedAttempts + 1,
      this.lastSentAt,
      this.windowStartedAt,
      this.sendsInWindow,
    );
  }

  private assertCanResend(now: Date): void {
    const availableAt = this.resendAvailableAt();
    if (availableAt.getTime() > now.getTime()) {
      throw new VerificationCodeThrottledError(availableAt, now);
    }
  }

  private windowEndsAt(): Date {
    return new Date(this.windowStartedAt.getTime() + POLICY.sendWindowMs);
  }
}
