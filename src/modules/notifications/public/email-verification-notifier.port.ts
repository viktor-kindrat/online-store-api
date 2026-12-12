export const EMAIL_VERIFICATION_NOTIFIER = 'EMAIL_VERIFICATION_NOTIFIER';

export interface EmailVerificationCodeNotice {
  email: string;
  code: string;
  expiresAt: Date;
}

export interface EmailVerificationNotifier {
  sendVerificationCode(notice: EmailVerificationCodeNotice): Promise<void>;
}
