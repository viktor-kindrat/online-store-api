import {
  FileMailTransport,
  InMemoryMailTransport,
  LogMailTransport,
  type MailTransport,
  SesTransport,
  SmtpTransport,
} from '@nestjs/mail';
import type { Env } from '../../../../infrastructure/config/env.schema.js';

type MailTransportKind = Env['MAIL_TRANSPORT'];

export type MailTransportSettings = Pick<
  Env,
  'MAIL_FILE_DIR' | 'SMTP_URL' | 'AWS_REGION'
>;

type MailTransportCreator = (settings: MailTransportSettings) => MailTransport;

const CREATORS: Record<MailTransportKind, MailTransportCreator> = {
  log: () => new LogMailTransport(),
  memory: () => new InMemoryMailTransport(),
  file: (settings) =>
    new FileMailTransport({ directory: settings.MAIL_FILE_DIR, log: true }),
  smtp: (settings) => new SmtpTransport({ url: requireSmtpUrl(settings) }),
  ses: (settings) => new SesTransport({ region: settings.AWS_REGION }),
};

function requireSmtpUrl(settings: MailTransportSettings): string {
  if (!settings.SMTP_URL) {
    throw new Error('SMTP_URL is required when MAIL_TRANSPORT=smtp');
  }
  return settings.SMTP_URL;
}

export function createMailTransport(
  kind: MailTransportKind,
  settings: MailTransportSettings,
): MailTransport {
  return CREATORS[kind](settings);
}
