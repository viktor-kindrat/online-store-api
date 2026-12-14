import { ConfigService } from '@nestjs/config';
import type { Mailer } from '@nestjs/mail';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../infrastructure/config/env.schema.js';
import { BrevoEmailVerificationNotifier } from './brevo/brevo-email-verification.notifier.js';
import { createEmailVerificationNotifier } from './email-verification-notifier.factory.js';
import { StoreLinks } from './links/store-links.js';
import { MailEmailVerificationNotifier } from './mail-email-verification.notifier.js';

const dependencies = {
  mailer: {} as Mailer,
  links: new StoreLinks(
    new ConfigService<Env, true>({
      WEB_PUBLIC_URL: 'https://shop.example.com',
    }),
  ),
};

describe('createEmailVerificationNotifier', () => {
  it('renders mails locally by default', () => {
    const notifier = createEmailVerificationNotifier(
      { MAIL_TEMPLATE_SOURCE: 'local' },
      dependencies,
    );

    expect(notifier).toBeInstanceOf(MailEmailVerificationNotifier);
  });

  it('uses the Brevo template when it is configured', () => {
    const notifier = createEmailVerificationNotifier(
      {
        MAIL_TEMPLATE_SOURCE: 'brevo',
        BREVO_API_KEY: 'key',
        BREVO_EMAIL_VERIFICATION_TEMPLATE_ID: 3,
      },
      dependencies,
    );

    expect(notifier).toBeInstanceOf(BrevoEmailVerificationNotifier);
  });

  it('fails fast when Brevo is selected without a template id', () => {
    expect(() =>
      createEmailVerificationNotifier(
        { MAIL_TEMPLATE_SOURCE: 'brevo', BREVO_API_KEY: 'key' },
        dependencies,
      ),
    ).toThrow('BREVO_EMAIL_VERIFICATION_TEMPLATE_ID');
  });
});
