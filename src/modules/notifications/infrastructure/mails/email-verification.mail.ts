import { Injectable } from '@nestjs/common';
import type { Mailable, MailContent } from '@nestjs/mail';
import type { EmailVerificationCodeNotice } from '../../public/email-verification-notifier.port.js';
import { StoreLinks } from '../links/store-links.js';
import { emailVerificationContent } from '../messages/email-verification.content.js';
import { emailVerificationParams } from '../messages/email-verification.params.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';

@Injectable()
export class EmailVerificationMail implements Mailable<EmailVerificationCodeNotice> {
  constructor(
    private readonly layout: BrandedEmailLayout,
    private readonly links: StoreLinks,
  ) {}

  render(notice: EmailVerificationCodeNotice): MailContent {
    const params = emailVerificationParams(notice, this.links);
    return this.layout.render(
      emailVerificationContent({
        code: params.code,
        expiresInMinutes: String(params.expiresInMinutes),
        verifyUrl: params.verifyUrl,
      }),
    );
  }
}
