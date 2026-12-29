import { Inject, Injectable } from '@nestjs/common';
import {
  EMAIL_CHANGE_NOTIFIER,
  type EmailChangeNotifier,
} from '../../../notifications/public/index.js';
import { EmailChangeRequest } from '../../domain/entities/email-change-request.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import { EmailUnchangedError } from '../../domain/errors/email-unchanged.error.js';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error.js';
import {
  EMAIL_CHANGE_REQUEST_REPOSITORY,
  type EmailChangeRequestRepository,
} from '../ports/email-change-request.repository.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';
import {
  VERIFICATION_CODE_SERVICE,
  type VerificationCodeService,
} from '../ports/verification-code.service.port.js';
import {
  toPendingEmailVerificationView,
  type PendingEmailVerificationView,
} from '../results/pending-email-verification-view.js';

export interface RequestEmailChangeCommand {
  userId: string;
  newEmail: string;
}

@Injectable()
export class RequestEmailChangeUseCase {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
    @Inject(EMAIL_CHANGE_REQUEST_REPOSITORY)
    private readonly requests: EmailChangeRequestRepository,
    @Inject(VERIFICATION_CODE_SERVICE)
    private readonly codes: VerificationCodeService,
    @Inject(EMAIL_CHANGE_NOTIFIER)
    private readonly notifier: EmailChangeNotifier,
  ) {}

  async execute(command: RequestEmailChangeCommand): Promise<PendingEmailVerificationView> {
    const newEmail = command.newEmail.toLowerCase();
    const user = await this.users.findById(command.userId);
    if (!user) {
      throw new UserNotFoundError();
    }
    if (user.email === newEmail) {
      throw new EmailUnchangedError();
    }
    if (await this.users.findByEmail(newEmail)) {
      throw new EmailAlreadyRegisteredError();
    }
    const now = new Date();
    const code = this.codes.generate();
    const codeHash = this.codes.hash(user.id, code);
    const previous = await this.requests.findByUserId(user.id);
    const request = previous
      ? previous.reissue(newEmail, codeHash, now)
      : EmailChangeRequest.issue(user.id, newEmail, codeHash, now);
    await this.notifier.sendEmailChangeCode({
      newEmail,
      code,
      expiresAt: request.challenge.expiresAt,
    });
    await this.requests.save(request);
    return toPendingEmailVerificationView(newEmail, request.challenge);
  }
}
