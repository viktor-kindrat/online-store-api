import { EmailVerificationChallenge } from './email-verification-challenge.js';

export class EmailChangeRequest {
  constructor(
    public readonly newEmail: string,
    public readonly challenge: EmailVerificationChallenge,
  ) {}

  static issue(
    userId: string,
    newEmail: string,
    codeHash: string,
    now: Date,
  ): EmailChangeRequest {
    return new EmailChangeRequest(
      newEmail,
      EmailVerificationChallenge.issue(userId, codeHash, now),
    );
  }

  reissue(newEmail: string, codeHash: string, now: Date): EmailChangeRequest {
    return new EmailChangeRequest(newEmail, this.challenge.reissue(codeHash, now));
  }

  withFailedAttempt(): EmailChangeRequest {
    return new EmailChangeRequest(this.newEmail, this.challenge.withFailedAttempt());
  }
}
