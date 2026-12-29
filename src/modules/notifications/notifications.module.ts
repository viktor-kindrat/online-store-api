import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mailer, MailModule } from '@nestjs/mail';
import type { Env } from '../../infrastructure/config/env.schema.js';
import { createEmailChangeNotifier } from './infrastructure/email-change-notifier.factory.js';
import { createEmailVerificationNotifier } from './infrastructure/email-verification-notifier.factory.js';
import { OrderPaidMail } from './infrastructure/mails/order-paid.mail.js';
import { createOrderPaidNotifier } from './infrastructure/order-paid-notifier.factory.js';
import { OrderStatusMail } from './infrastructure/mails/order-status.mail.js';
import { createOrderStatusNotifier } from './infrastructure/order-status-notifier.factory.js';
import { StoreLinks } from './infrastructure/links/store-links.js';
import { EmailChangeMail } from './infrastructure/mails/email-change.mail.js';
import { EmailVerificationMail } from './infrastructure/mails/email-verification.mail.js';
import { BrandedEmailLayout } from './infrastructure/templates/branded-email.layout.js';
import { createMailTransport } from './infrastructure/transport/mail-transport.factory.js';
import { EMAIL_CHANGE_NOTIFIER } from './public/email-change-notifier.port.js';
import { EMAIL_VERIFICATION_NOTIFIER } from './public/email-verification-notifier.port.js';
import { ORDER_PAID_NOTIFIER } from './public/order-paid-notifier.port.js';
import { ORDER_STATUS_NOTIFIER } from './public/order-status-notifier.port.js';

function senderSettings(config: ConfigService<Env, true>) {
  return {
    MAIL_TEMPLATE_SOURCE: config.get('MAIL_TEMPLATE_SOURCE', { infer: true }),
    BREVO_API_KEY: config.get('BREVO_API_KEY', { infer: true }),
    MAIL_FROM_ADDRESS: config.get('MAIL_FROM_ADDRESS', { infer: true }),
    MAIL_FROM_NAME: config.get('MAIL_FROM_NAME', { infer: true }),
  };
}

const MAIL_RETRY_ATTEMPTS = 3;

@Module({
  imports: [
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        transport: createMailTransport(
          config.get('MAIL_TRANSPORT', { infer: true }),
          {
            MAIL_FILE_DIR: config.get('MAIL_FILE_DIR', { infer: true }),
            SMTP_URL: config.get('SMTP_URL', { infer: true }),
            AWS_REGION: config.get('AWS_REGION', { infer: true }),
          },
        ),
        from: {
          name: config.get('MAIL_FROM_NAME', { infer: true }),
          address: config.get('MAIL_FROM_ADDRESS', { infer: true }),
        },
        retry: MAIL_RETRY_ATTEMPTS,
      }),
    }),
  ],
  providers: [
    StoreLinks,
    BrandedEmailLayout,
    EmailVerificationMail,
    EmailChangeMail,
    OrderPaidMail,
    OrderStatusMail,
    {
      provide: ORDER_PAID_NOTIFIER,
      inject: [ConfigService, Mailer, OrderPaidMail],
      useFactory: (
        config: ConfigService<Env, true>,
        mailer: Mailer,
        mail: OrderPaidMail,
      ) => createOrderPaidNotifier(senderSettings(config), { mailer, mail }),
    },
    {
      provide: ORDER_STATUS_NOTIFIER,
      inject: [ConfigService, Mailer, OrderStatusMail],
      useFactory: (
        config: ConfigService<Env, true>,
        mailer: Mailer,
        mail: OrderStatusMail,
      ) => createOrderStatusNotifier(senderSettings(config), { mailer, mail }),
    },
    {
      provide: EMAIL_CHANGE_NOTIFIER,
      inject: [ConfigService, Mailer, EmailChangeMail],
      useFactory: (
        config: ConfigService<Env, true>,
        mailer: Mailer,
        mail: EmailChangeMail,
      ) => createEmailChangeNotifier(senderSettings(config), { mailer, mail }),
    },
    {
      provide: EMAIL_VERIFICATION_NOTIFIER,
      inject: [ConfigService, Mailer, StoreLinks],
      useFactory: (
        config: ConfigService<Env, true>,
        mailer: Mailer,
        links: StoreLinks,
      ) =>
        createEmailVerificationNotifier(
          {
            MAIL_TEMPLATE_SOURCE: config.get('MAIL_TEMPLATE_SOURCE', {
              infer: true,
            }),
            BREVO_API_KEY: config.get('BREVO_API_KEY', { infer: true }),
            BREVO_EMAIL_VERIFICATION_TEMPLATE_ID: config.get(
              'BREVO_EMAIL_VERIFICATION_TEMPLATE_ID',
              { infer: true },
            ),
          },
          { mailer, links },
        ),
    },
  ],
  exports: [
    EMAIL_CHANGE_NOTIFIER,
    EMAIL_VERIFICATION_NOTIFIER,
    ORDER_PAID_NOTIFIER,
    ORDER_STATUS_NOTIFIER,
  ],
})
export class NotificationsModule {}
