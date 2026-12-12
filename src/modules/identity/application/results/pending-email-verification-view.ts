import type { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';

export class PendingEmailVerificationView {
  email: string;
  codeExpiresAt: string;
  resendAvailableAt: string;
}

export function toPendingEmailVerificationView(
  email: string,
  challenge: EmailVerificationChallenge,
): PendingEmailVerificationView {
  return {
    email,
    codeExpiresAt: challenge.expiresAt.toISOString(),
    resendAvailableAt: challenge.resendAvailableAt().toISOString(),
  };
}
