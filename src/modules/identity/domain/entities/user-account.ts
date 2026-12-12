import { randomUUID } from 'node:crypto';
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

  verifyEmail(now: Date): UserAccount {
    return new UserAccount(this.id, this.email, this.passwordHash, this.role, now);
  }
}
