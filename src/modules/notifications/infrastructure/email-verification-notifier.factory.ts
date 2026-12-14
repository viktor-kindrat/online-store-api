import type { Mailer } from '@nestjs/mail';
import type { Env } from '../../../infrastructure/config/env.schema.js';
import type { EmailVerificationNotifier } from '../public/email-verification-notifier.port.js';
import { BrevoEmailVerificationNotifier } from './brevo/brevo-email-verification.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo/brevo-transactional-email.client.js';
import type { StoreLinks } from './links/store-links.js';
import { MailEmailVerificationNotifier } from './mail-email-verification.notifier.js';

export type EmailVerificationNotifierSettings = Pick<
  Env,
  | 'MAIL_TEMPLATE_SOURCE'
  | 'BREVO_API_KEY'
  | 'BREVO_EMAIL_VERIFICATION_TEMPLATE_ID'
>;

interface NotifierDependencies {
  mailer: Mailer;
  links: StoreLinks;
}

type NotifierCreator = (
  settings: EmailVerificationNotifierSettings,
  dependencies: NotifierDependencies,
) => EmailVerificationNotifier;

const CREATORS: Record<Env['MAIL_TEMPLATE_SOURCE'], NotifierCreator> = {
  local: (_settings, { mailer }) => new MailEmailVerificationNotifier(mailer),
  brevo: (settings, { links }) =>
    new BrevoEmailVerificationNotifier(
      new BrevoTransactionalEmailClient(
        required(settings.BREVO_API_KEY, 'BREVO_API_KEY'),
      ),
      required(
        settings.BREVO_EMAIL_VERIFICATION_TEMPLATE_ID,
        'BREVO_EMAIL_VERIFICATION_TEMPLATE_ID',
      ),
      links,
    ),
};

function required<TValue>(value: TValue | undefined, name: string): TValue {
  if (value === undefined || value === '') {
    throw new Error(`${name} is required when MAIL_TEMPLATE_SOURCE=brevo`);
  }
  return value;
}

export function createEmailVerificationNotifier(
  settings: EmailVerificationNotifierSettings,
  dependencies: NotifierDependencies,
): EmailVerificationNotifier {
  return CREATORS[settings.MAIL_TEMPLATE_SOURCE](settings, dependencies);
}
