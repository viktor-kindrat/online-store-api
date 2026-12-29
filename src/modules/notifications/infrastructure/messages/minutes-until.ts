const MS_PER_MINUTE = 60_000;

export function minutesUntil(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(1, Math.round((expiresAt.getTime() - now.getTime()) / MS_PER_MINUTE));
}
