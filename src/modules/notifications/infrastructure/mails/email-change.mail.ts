import { Injectable } from '@nestjs/common';
import type { Mailable, MailContent } from '@nestjs/mail';
import type { EmailChangeCodeNotice } from '../../public/email-change-notifier.port.js';
import { emailChangeContent } from '../messages/email-change.content.js';
import { minutesUntil } from '../messages/minutes-until.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';

@Injectable()
export class EmailChangeMail implements Mailable<EmailChangeCodeNotice> {
  constructor(private readonly layout: BrandedEmailLayout) {}

  render(notice: EmailChangeCodeNotice): MailContent {
    return this.layout.render(
      emailChangeContent({
        code: notice.code,
        expiresInMinutes: minutesUntil(notice.expiresAt),
      }),
    );
  }
}
