import type { Mailer } from '@nestjs/mail';
import type { EmailChangeNotifier } from '../public/email-change-notifier.port.js';
import { BrevoEmailChangeNotifier } from './brevo/brevo-email-change.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo/brevo-transactional-email.client.js';
import { MailEmailChangeNotifier } from './mail-email-change.notifier.js';
import type { MailSenderSettings } from './mail-sender.settings.js';
import type { EmailChangeMail } from './mails/email-change.mail.js';

interface NotifierDependencies {
  mailer: Mailer;
  mail: EmailChangeMail;
}

export function createEmailChangeNotifier(
  settings: MailSenderSettings,
  { mailer, mail }: NotifierDependencies,
): EmailChangeNotifier {
  if (settings.MAIL_TEMPLATE_SOURCE === 'brevo' && settings.BREVO_API_KEY) {
    return new BrevoEmailChangeNotifier(
      new BrevoTransactionalEmailClient(settings.BREVO_API_KEY),
      mail,
      { email: settings.MAIL_FROM_ADDRESS, name: settings.MAIL_FROM_NAME },
    );
  }
  return new MailEmailChangeNotifier(mailer);
}
