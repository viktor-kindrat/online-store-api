import type { Mailer } from '@nestjs/mail';
import type { OrderStatusNotifier } from '../public/order-status-notifier.port.js';
import { BrevoOrderStatusNotifier } from './brevo/brevo-order-status.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo/brevo-transactional-email.client.js';
import { MailOrderStatusNotifier } from './mail-order-status.notifier.js';
import type { MailSenderSettings } from './mail-sender.settings.js';
import type { OrderStatusMail } from './mails/order-status.mail.js';

interface NotifierDependencies {
  mailer: Mailer;
  mail: OrderStatusMail;
}

export function createOrderStatusNotifier(
  settings: MailSenderSettings,
  { mailer, mail }: NotifierDependencies,
): OrderStatusNotifier {
  if (settings.MAIL_TEMPLATE_SOURCE === 'brevo' && settings.BREVO_API_KEY) {
    return new BrevoOrderStatusNotifier(
      new BrevoTransactionalEmailClient(settings.BREVO_API_KEY),
      mail,
      { email: settings.MAIL_FROM_ADDRESS, name: settings.MAIL_FROM_NAME },
    );
  }
  return new MailOrderStatusNotifier(mailer);
}
