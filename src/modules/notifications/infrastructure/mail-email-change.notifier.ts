import type { Mailer } from '@nestjs/mail';
import type {
  EmailChangeCodeNotice,
  EmailChangeNotifier,
} from '../public/email-change-notifier.port.js';
import { EmailChangeMail } from './mails/email-change.mail.js';

export class MailEmailChangeNotifier implements EmailChangeNotifier {
  constructor(private readonly mailer: Mailer) {}

  async sendEmailChangeCode(notice: EmailChangeCodeNotice): Promise<void> {
    await this.mailer.send(EmailChangeMail, { to: notice.newEmail, data: notice });
  }
}
