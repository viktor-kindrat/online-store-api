import { Inject, Injectable } from '@nestjs/common';
import { EmailNotVerifiedError } from '../../domain/errors/email-not-verified.error.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';

@Injectable()
export class EnsureEmailVerifiedUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
  ) {}

  async execute(userId: string): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user?.isEmailVerified) {
      throw new EmailNotVerifiedError();
    }
  }
}
