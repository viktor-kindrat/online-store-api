import type {
  EmailVerificationCodeNotice,
  EmailVerificationNotifier,
} from '../../public/email-verification-notifier.port.js';
import type { StoreLinks } from '../links/store-links.js';
import { emailVerificationParams } from '../messages/email-verification.params.js';
import type { BrevoTransactionalEmailClient } from './brevo-transactional-email.client.js';

export class BrevoEmailVerificationNotifier implements EmailVerificationNotifier {
  constructor(
    private readonly client: BrevoTransactionalEmailClient,
    private readonly templateId: number,
    private readonly links: StoreLinks,
  ) {}

  sendVerificationCode(notice: EmailVerificationCodeNotice): Promise<void> {
    return this.client.sendTemplate({
      to: notice.email,
      templateId: this.templateId,
      params: emailVerificationParams(notice, this.links),
    });
  }
}
