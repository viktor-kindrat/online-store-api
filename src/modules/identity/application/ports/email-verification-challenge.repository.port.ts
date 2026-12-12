import type { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';

export const EMAIL_VERIFICATION_CHALLENGE_REPOSITORY = 'EMAIL_VERIFICATION_CHALLENGE_REPOSITORY';

export interface EmailVerificationChallengeRepository {
  findByUserId(userId: string): Promise<EmailVerificationChallenge | null>;
  save(challenge: EmailVerificationChallenge): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}
