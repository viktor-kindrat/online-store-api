import { EMAIL_VERIFICATION_POLICY } from '../../../domain/email-verification.policy.js';

export const VERIFICATION_CODE_PATTERN = new RegExp(
  `^\\d{${EMAIL_VERIFICATION_POLICY.codeLength}}$`,
);
