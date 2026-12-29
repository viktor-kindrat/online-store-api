import type {
  EmailChangeCodeNotice,
  EmailChangeNotifier,
} from '../../public/email-change-notifier.port.js';
import type { EmailChangeMail } from '../mails/email-change.mail.js';
import type {
  BrevoSender,
  BrevoTransactionalEmailClient,
} from './brevo-transactional-email.client.js';

export class BrevoEmailChangeNotifier implements EmailChangeNotifier {
  constructor(
    private readonly client: BrevoTransactionalEmailClient,
    private readonly mail: EmailChangeMail,
    private readonly sender: BrevoSender,
  ) {}

  async sendEmailChangeCode(notice: EmailChangeCodeNotice): Promise<void> {
    const content = this.mail.render(notice);
    await this.client.sendHtml({
      to: notice.newEmail,
      sender: this.sender,
      subject: content.subject,
      html: String(content.html ?? ''),
      text: content.text ?? '',
    });
  }
}
