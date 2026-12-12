import { describe, expect, it } from 'vitest';
import { EMAIL_VERIFICATION_POLICY as POLICY } from '../email-verification.policy.js';
import { VerificationAttemptsExceededError } from '../errors/verification-attempts-exceeded.error.js';
import { VerificationCodeExpiredError } from '../errors/verification-code-expired.error.js';
import { VerificationCodeThrottledError } from '../errors/verification-code-throttled.error.js';
import { EmailVerificationChallenge } from './email-verification-challenge.js';

const START = new Date('2026-12-12T10:00:00.000Z');

function at(offsetMs: number): Date {
  return new Date(START.getTime() + offsetMs);
}

describe('EmailVerificationChallenge', () => {
  it('expires the code after the configured lifetime', () => {
    const challenge = EmailVerificationChallenge.issue('user-1', 'hash', START);

    expect(challenge.expiresAt).toEqual(at(POLICY.codeTtlMs));
    expect(() => challenge.assertCanBeConfirmed(at(POLICY.codeTtlMs - 1))).not.toThrow();
    expect(() => challenge.assertCanBeConfirmed(at(POLICY.codeTtlMs))).toThrow(
      VerificationCodeExpiredError,
    );
  });

  it('refuses a resend during the cooldown and reports when it becomes available', () => {
    const challenge = EmailVerificationChallenge.issue('user-1', 'hash', START);

    expect(() => challenge.reissue('next', at(POLICY.resendCooldownMs - 1))).toThrow(
      VerificationCodeThrottledError,
    );
    expect(challenge.resendAvailableAt()).toEqual(at(POLICY.resendCooldownMs));
  });

  it('issues a fresh code with reset attempts after the cooldown', () => {
    const failed = EmailVerificationChallenge.issue('user-1', 'hash', START).withFailedAttempt();

    const reissued = failed.reissue('next', at(POLICY.resendCooldownMs));

    expect(reissued.codeHash).toBe('next');
    expect(reissued.failedAttempts).toBe(0);
    expect(reissued.sendsInWindow).toBe(2);
    expect(reissued.expiresAt).toEqual(at(POLICY.resendCooldownMs + POLICY.codeTtlMs));
  });

  it('caps the number of sends within the window', () => {
    let challenge = EmailVerificationChallenge.issue('user-1', 'hash', START);
    for (let send = 1; send < POLICY.maxSendsPerWindow; send += 1) {
      challenge = challenge.reissue('hash', at(send * POLICY.resendCooldownMs));
    }
    const afterCooldown = at(POLICY.maxSendsPerWindow * POLICY.resendCooldownMs);

    expect(() => challenge.reissue('hash', afterCooldown)).toThrow(VerificationCodeThrottledError);
    expect(challenge.resendAvailableAt()).toEqual(at(POLICY.sendWindowMs));
    expect(challenge.reissue('hash', at(POLICY.sendWindowMs)).sendsInWindow).toBe(1);
  });

  it('locks the code after too many failed attempts', () => {
    let challenge = EmailVerificationChallenge.issue('user-1', 'hash', START);
    for (let attempt = 0; attempt < POLICY.maxFailedAttempts; attempt += 1) {
      challenge = challenge.withFailedAttempt();
    }

    expect(() => challenge.assertCanBeConfirmed(START)).toThrow(VerificationAttemptsExceededError);
  });

  it('exposes the retry delay on the throttling error', () => {
    const challenge = EmailVerificationChallenge.issue('user-1', 'hash', START);

    try {
      challenge.reissue('next', at(15_000));
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(VerificationCodeThrottledError);
      expect((error as VerificationCodeThrottledError).details).toEqual({
        retryAfterSeconds: 45,
        resendAvailableAt: at(POLICY.resendCooldownMs).toISOString(),
      });
    }
  });
});
