const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

export const EMAIL_VERIFICATION_POLICY = {
  codeLength: 6,
  codeTtlMs: 10 * MINUTE_MS,
  resendCooldownMs: 60 * SECOND_MS,
  sendWindowMs: 60 * MINUTE_MS,
  maxSendsPerWindow: 5,
  maxFailedAttempts: 5,
} as const;
