import type { MailContent } from '@nestjs/mail';
import type { EmailVerificationParams } from '../messages/email-verification.params.js';
import { emailVerificationContent } from '../messages/email-verification.content.js';
import type { BrandedEmailLayout } from '../templates/branded-email.layout.js';

type ParamName<TParams> = Extract<keyof TParams, string>;

function placeholder<TParams>(name: ParamName<TParams>): string {
  return `{{ params.${name} }}`;
}

export const BREVO_STORE_URL_PLACEHOLDER =
  placeholder<EmailVerificationParams>('storeUrl');

export interface BrevoTemplateDraft {
  name: string;
  content: MailContent;
}

export function brevoTemplateDrafts(
  layout: BrandedEmailLayout,
): BrevoTemplateDraft[] {
  return [
    {
      name: 'email-verification',
      content: layout.render(
        emailVerificationContent({
          code: placeholder<EmailVerificationParams>('code'),
          expiresInMinutes:
            placeholder<EmailVerificationParams>('expiresInMinutes'),
          verifyUrl: placeholder<EmailVerificationParams>('verifyUrl'),
        }),
      ),
    },
  ];
}
