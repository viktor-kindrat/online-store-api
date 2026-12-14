import type { Mailer } from '@nestjs/mail';
import type {
  EmailVerificationCodeNotice,
  EmailVerificationNotifier,
} from '../public/email-verification-notifier.port.js';
import { EmailVerificationMail } from './mails/email-verification.mail.js';

export class MailEmailVerificationNotifier implements EmailVerificationNotifier {
  constructor(private readonly mailer: Mailer) {}

  async sendVerificationCode(
    notice: EmailVerificationCodeNotice,
  ): Promise<void> {
    await this.mailer.send(EmailVerificationMail, {
      to: notice.email,
      data: notice,
    });
  }
}
