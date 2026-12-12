import type { Mailer } from '@nestjs/mail';
import type { Env } from '../../../infrastructure/config/env.schema.js';
import type { OrderPaidNotifier } from '../public/order-paid-notifier.port.js';
import { BrevoOrderPaidNotifier } from './brevo/brevo-order-paid.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo/brevo-transactional-email.client.js';
import { MailOrderPaidNotifier } from './mail-order-paid.notifier.js';
import type { OrderPaidMail } from './mails/order-paid.mail.js';

export type OrderPaidNotifierSettings = Pick<
  Env,
  'MAIL_TEMPLATE_SOURCE' | 'BREVO_API_KEY' | 'MAIL_FROM_ADDRESS' | 'MAIL_FROM_NAME'
>;

interface NotifierDependencies {
  mailer: Mailer;
  mail: OrderPaidMail;
}

export function createOrderPaidNotifier(
  settings: OrderPaidNotifierSettings,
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
