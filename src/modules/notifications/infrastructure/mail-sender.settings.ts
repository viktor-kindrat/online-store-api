import type { Env } from '../../../infrastructure/config/env.schema.js';

export type MailSenderSettings = Pick<
  Env,
  | 'MAIL_TEMPLATE_SOURCE'
  | 'BREVO_API_KEY'
  | 'MAIL_FROM_ADDRESS'
  | 'MAIL_FROM_NAME'
>;
