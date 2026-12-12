const MINUTE_MS = 60_000;

export const AUTH_RATE_LIMIT = { default: { limit: 10, ttl: MINUTE_MS } };
export const VERIFICATION_CODE_REQUEST_RATE_LIMIT = { default: { limit: 3, ttl: MINUTE_MS } };
export const VERIFICATION_CODE_CONFIRM_RATE_LIMIT = { default: { limit: 10, ttl: MINUTE_MS } };
