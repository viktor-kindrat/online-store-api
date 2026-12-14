import type { Mailer } from '@nestjs/mail';
import type { OrderPaidNotifier } from '../public/order-paid-notifier.port.js';
import { BrevoOrderPaidNotifier } from './brevo/brevo-order-paid.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo/brevo-transactional-email.client.js';
import { MailOrderPaidNotifier } from './mail-order-paid.notifier.js';
import type { MailSenderSettings } from './mail-sender.settings.js';
import type { OrderPaidMail } from './mails/order-paid.mail.js';

interface NotifierDependencies {
  mailer: Mailer;
  mail: OrderPaidMail;
}

export function createOrderPaidNotifier(
  settings: MailSenderSettings,
  { mailer, mail }: NotifierDependencies,
): OrderPaidNotifier {
  if (settings.MAIL_TEMPLATE_SOURCE === 'brevo' && settings.BREVO_API_KEY) {
    return new BrevoOrderPaidNotifier(
      new BrevoTransactionalEmailClient(settings.BREVO_API_KEY),
      mail,
      { email: settings.MAIL_FROM_ADDRESS, name: settings.MAIL_FROM_NAME },
    );
  }
  return new MailOrderPaidNotifier(mailer);
}
