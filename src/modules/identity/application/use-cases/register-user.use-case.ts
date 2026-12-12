import { Inject, Injectable } from '@nestjs/common';
import { UserAccount } from '../../domain/entities/user-account.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../ports/password-hasher.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';
import type { PendingEmailVerificationView } from '../results/pending-email-verification-view.js';
import { EmailVerificationCodeDispatcher } from '../services/email-verification-code.dispatcher.js';

export interface RegisterUserCommand {
  email: string;
  password: string;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    private readonly verificationCodes: EmailVerificationCodeDispatcher,
  ) {}

  async execute(command: RegisterUserCommand): Promise<PendingEmailVerificationView> {
    const email = command.email.toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      return this.resumePendingRegistration(existing, command.password);
    }
    const passwordHash = await this.hasher.hash(command.password);
    const user = UserAccount.register(email, passwordHash);
    await this.users.save(user);
    return this.verificationCodes.dispatch(user);
  }

  private async resumePendingRegistration(
    user: UserAccount,
    password: string,
  ): Promise<PendingEmailVerificationView> {
    if (user.isEmailVerified) {
      throw new EmailAlreadyRegisteredError();
    }
    if (await this.hasher.compare(password, user.passwordHash)) {
      return this.verificationCodes.dispatch(user);
    }
    const reRegistered = user.withPendingPassword(await this.hasher.hash(password));
    const pending = await this.verificationCodes.dispatch(reRegistered);
    await this.users.save(reRegistered);
    return pending;
  }
}
