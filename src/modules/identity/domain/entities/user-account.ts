import { randomUUID } from 'node:crypto';
import { EmailAlreadyVerifiedError } from '../errors/email-already-verified.error.js';
import type { UserRole } from '../user-role.js';

export class UserAccount {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly role: UserRole,
    public readonly emailVerifiedAt: Date | null,
  ) {}

  static register(email: string, passwordHash: string): UserAccount {
    return new UserAccount(randomUUID(), email.toLowerCase(), passwordHash, 'CUSTOMER', null);
  }

  get isEmailVerified(): boolean {
    return this.emailVerifiedAt !== null;
  }

  withPendingPassword(passwordHash: string): UserAccount {
    if (this.isEmailVerified) {
      throw new EmailAlreadyVerifiedError();
    }
    return new UserAccount(this.id, this.email, passwordHash, this.role, null);
  }

  changeEmail(verifiedEmail: string, now: Date): UserAccount {
    return new UserAccount(this.id, verifiedEmail, this.passwordHash, this.role, now);
  }

  verifyEmail(now: Date): UserAccount {
    return new UserAccount(this.id, this.email, this.passwordHash, this.role, now);
  }
}
