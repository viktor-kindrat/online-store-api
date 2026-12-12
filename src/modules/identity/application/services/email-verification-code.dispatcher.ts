import { Inject, Injectable } from '@nestjs/common';
import {
  EMAIL_VERIFICATION_NOTIFIER,
  type EmailVerificationNotifier,
} from '../../../notifications/public/index.js';
import { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';
import type { UserAccount } from '../../domain/entities/user-account.js';
import {
  EMAIL_VERIFICATION_CHALLENGE_REPOSITORY,
  type EmailVerificationChallengeRepository,
} from '../ports/email-verification-challenge.repository.port.js';
import {
  VERIFICATION_CODE_SERVICE,
  type VerificationCodeService,
} from '../ports/verification-code.service.port.js';
import {
  toPendingEmailVerificationView,
  type PendingEmailVerificationView,
} from '../results/pending-email-verification-view.js';

@Injectable()
export class EmailVerificationCodeDispatcher {
  constructor(
    @Inject(EMAIL_VERIFICATION_CHALLENGE_REPOSITORY)
    private readonly challenges: EmailVerificationChallengeRepository,
    @Inject(VERIFICATION_CODE_SERVICE)
    private readonly codes: VerificationCodeService,
    @Inject(EMAIL_VERIFICATION_NOTIFIER)
    private readonly notifier: EmailVerificationNotifier,
  ) {}

  async dispatch(user: UserAccount): Promise<PendingEmailVerificationView> {
    const now = new Date();
    const code = this.codes.generate();
    const codeHash = this.codes.hash(user.id, code);
    const previous = await this.challenges.findByUserId(user.id);
    const challenge = previous
      ? previous.reissue(codeHash, now)
      : EmailVerificationChallenge.issue(user.id, codeHash, now);
    await this.notifier.sendVerificationCode({
      email: user.email,
      code,
      expiresAt: challenge.expiresAt,
    });
    await this.challenges.save(challenge);
    return toPendingEmailVerificationView(user.email, challenge);
  }
}
