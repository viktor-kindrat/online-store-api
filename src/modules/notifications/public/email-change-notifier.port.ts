export const EMAIL_CHANGE_NOTIFIER = 'EMAIL_CHANGE_NOTIFIER';

export interface EmailChangeCodeNotice {
  newEmail: string;
  code: string;
  expiresAt: Date;
}

export interface EmailChangeNotifier {
  sendEmailChangeCode(notice: EmailChangeCodeNotice): Promise<void>;
}
