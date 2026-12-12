import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyVerifiedError } from '../../domain/errors/email-already-verified.error.js';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';
import type { PendingEmailVerificationView } from '../results/pending-email-verification-view.js';
import { EmailVerificationCodeDispatcher } from '../services/email-verification-code.dispatcher.js';

export interface RequestEmailVerificationCodeCommand {
  email: string;
}

@Injectable()
export class RequestEmailVerificationCodeUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
    private readonly verificationCodes: EmailVerificationCodeDispatcher,
  ) {}

  async execute(
    command: RequestEmailVerificationCodeCommand,
  ): Promise<PendingEmailVerificationView> {
    const user = await this.users.findByEmail(command.email.toLowerCase());
    if (!user) {
      throw new UserNotFoundError();
    }
    if (user.isEmailVerified) {
      throw new EmailAlreadyVerifiedError();
    }
    return this.verificationCodes.dispatch(user);
  }
}
