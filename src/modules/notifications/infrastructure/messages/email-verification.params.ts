import type { EmailVerificationCodeNotice } from '../../public/email-verification-notifier.port.js';
import type { StoreLinks } from '../links/store-links.js';
import { minutesUntil } from './minutes-until.js';

export interface EmailVerificationParams {
  [name: string]: string | number;
  code: string;
  expiresInMinutes: number;
  verifyUrl: string;
  storeUrl: string;
}

export function emailVerificationParams(
  notice: EmailVerificationCodeNotice,
  links: StoreLinks,
  now: Date = new Date(),
): EmailVerificationParams {
  return {
    code: notice.code,
    expiresInMinutes: minutesUntil(notice.expiresAt, now),
    verifyUrl: links.verifyEmail(notice.email),
    storeUrl: links.home,
  };
}
