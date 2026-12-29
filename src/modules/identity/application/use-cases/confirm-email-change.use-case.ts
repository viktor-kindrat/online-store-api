import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import { InvalidVerificationCodeError } from '../../domain/errors/invalid-verification-code.error.js';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error.js';
import {
  EMAIL_CHANGE_REQUEST_REPOSITORY,
  type EmailChangeRequestRepository,
} from '../ports/email-change-request.repository.port.js';
import {
  EMAIL_VERIFICATION_CHALLENGE_REPOSITORY,
  type EmailVerificationChallengeRepository,
} from '../ports/email-verification-challenge.repository.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';
import {
  VERIFICATION_CODE_SERVICE,
  type VerificationCodeService,
} from '../ports/verification-code.service.port.js';
import { toUserView, type UserView } from '../results/user-view.js';

export interface ConfirmEmailChangeCommand {
  userId: string;
  code: string;
}

@Injectable()
export class ConfirmEmailChangeUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
    @Inject(EMAIL_CHANGE_REQUEST_REPOSITORY)
    private readonly requests: EmailChangeRequestRepository,
    @Inject(EMAIL_VERIFICATION_CHALLENGE_REPOSITORY)
    private readonly verificationChallenges: EmailVerificationChallengeRepository,
    @Inject(VERIFICATION_CODE_SERVICE)
    private readonly codes: VerificationCodeService,
  ) {}

  async execute(command: ConfirmEmailChangeCommand): Promise<UserView> {
    const now = new Date();
    const user = await this.users.findById(command.userId);
    if (!user) {
      throw new UserNotFoundError();
    }
    const request = await this.requests.findByUserId(user.id);
    if (!request) {
      throw new InvalidVerificationCodeError();
    }
    request.challenge.assertCanBeConfirmed(now);
    if (!this.codes.matches(user.id, command.code, request.challenge.codeHash)) {
      await this.requests.save(request.withFailedAttempt());
      throw new InvalidVerificationCodeError();
    }
    if (await this.users.findByEmail(request.newEmail)) {
      throw new EmailAlreadyRegisteredError();
    }
    const changed = user.changeEmail(request.newEmail, now);
    await this.users.save(changed);
    await this.requests.deleteByUserId(user.id);
    await this.verificationChallenges.deleteByUserId(user.id);
    return toUserView(changed);
  }
}
