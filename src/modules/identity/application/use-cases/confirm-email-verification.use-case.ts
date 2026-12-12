import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyVerifiedError } from '../../domain/errors/email-already-verified.error.js';
import { InvalidVerificationCodeError } from '../../domain/errors/invalid-verification-code.error.js';
import {
  EMAIL_VERIFICATION_CHALLENGE_REPOSITORY,
  type EmailVerificationChallengeRepository,
} from '../ports/email-verification-challenge.repository.port.js';
import type { AuthTokens } from '../ports/token-service.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';
import {
  VERIFICATION_CODE_SERVICE,
  type VerificationCodeService,
} from '../ports/verification-code.service.port.js';
import { toUserView, type UserView } from '../results/user-view.js';
import { AuthTokenIssuer } from '../services/auth-token-issuer.js';

import { RegistrationPasswordChangedError } from '../../domain/errors/registration-password-changed.error.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../ports/password-hasher.port.js';

export interface ConfirmEmailVerificationCommand {
  email: string;
  code: string;
  password?: string;
}

export interface ConfirmEmailVerificationResult {
  user: UserView;
  tokens: AuthTokens;
}

@Injectable()
export class ConfirmEmailVerificationUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
    @Inject(EMAIL_VERIFICATION_CHALLENGE_REPOSITORY)
    private readonly challenges: EmailVerificationChallengeRepository,
    @Inject(VERIFICATION_CODE_SERVICE)
    private readonly codes: VerificationCodeService,
    private readonly issuer: AuthTokenIssuer,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
  ) {}

  async execute(
    command: ConfirmEmailVerificationCommand,
  ): Promise<ConfirmEmailVerificationResult> {
    const now = new Date();
    const user = await this.users.findByEmail(command.email.toLowerCase());
    if (!user) {
      throw new InvalidVerificationCodeError();
    }
    if (user.isEmailVerified) {
      throw new EmailAlreadyVerifiedError();
    }
    const challenge = await this.challenges.findByUserId(user.id);
    if (!challenge) {
      throw new InvalidVerificationCodeError();
    }
    challenge.assertCanBeConfirmed(now);
    if (!this.codes.matches(user.id, command.code, challenge.codeHash)) {
      await this.challenges.save(challenge.withFailedAttempt());
      throw new InvalidVerificationCodeError();
    }
    if (
      command.password !== undefined &&
      !(await this.hasher.compare(command.password, user.passwordHash))
    ) {
      throw new RegistrationPasswordChangedError();
    }
    const verified = user.verifyEmail(now);
    await this.users.save(verified);
    await this.challenges.deleteByUserId(user.id);
    const tokens = await this.issuer.issue(verified);
    return { user: toUserView(verified), tokens };
  }
}
