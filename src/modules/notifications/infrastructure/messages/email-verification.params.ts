import type { EmailVerificationCodeNotice } from '../../public/email-verification-notifier.port.js';
import type { StoreLinks } from '../links/store-links.js';

const MS_PER_MINUTE = 60_000;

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
    expiresInMinutes: Math.max(
      1,
      Math.round((notice.expiresAt.getTime() - now.getTime()) / MS_PER_MINUTE),
    ),
    verifyUrl: links.verifyEmail(notice.email),
    storeUrl: links.home,
  };
}
