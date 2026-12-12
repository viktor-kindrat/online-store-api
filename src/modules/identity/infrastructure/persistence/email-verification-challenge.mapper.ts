import { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';
import { EmailVerificationChallengeOrmEntity } from './email-verification-challenge.orm-entity.js';

export function toEmailVerificationChallengeDomain(
  row: EmailVerificationChallengeOrmEntity,
): EmailVerificationChallenge {
  return new EmailVerificationChallenge(
    row.userId,
    row.codeHash,
    row.expiresAt,
    row.failedAttempts,
    row.lastSentAt,
    row.windowStartedAt,
    row.sendsInWindow,
  );
}

export function toEmailVerificationChallengeOrm(
  challenge: EmailVerificationChallenge,
): EmailVerificationChallengeOrmEntity {
  const row = new EmailVerificationChallengeOrmEntity();
  row.userId = challenge.userId;
  row.codeHash = challenge.codeHash;
  row.expiresAt = challenge.expiresAt;
  row.failedAttempts = challenge.failedAttempts;
  row.lastSentAt = challenge.lastSentAt;
  row.windowStartedAt = challenge.windowStartedAt;
  row.sendsInWindow = challenge.sendsInWindow;
  return row;
}
