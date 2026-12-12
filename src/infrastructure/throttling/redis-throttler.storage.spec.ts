import type { Redis } from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

function storageReturning(reply: unknown): {
  storage: RedisThrottlerStorage;
  evalFn: ReturnType<typeof vi.fn>;
} {
  const evalFn = vi.fn().mockImplementation(() =>
    reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply),
  );
  return {
    storage: new RedisThrottlerStorage({ eval: evalFn } as unknown as Redis),
    evalFn,
  };
}

describe('RedisThrottlerStorage', () => {
  it('counts hits per throttler and client key in Redis', async () => {
    const { storage, evalFn } = storageReturning([3, 58_500, 0, 0]);

    const record = await storage.increment('client-hash', 60_000, 10, 60_000, 'auth');

    expect(record).toEqual({
      totalHits: 3,
      timeToExpire: 59,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
    expect(evalFn).toHaveBeenCalledWith(
      expect.any(String),
      2,
      'throttle:auth:client-hash:hits',
      'throttle:auth:client-hash:block',
      60_000,
      10,
      60_000,
    );
  });

  it('reports a blocked client with the remaining block time', async () => {
    const { storage } = storageReturning([11, 30_000, 1, 45_200]);

    const record = await storage.increment('client-hash', 60_000, 10, 60_000, 'auth');

    expect(record.isBlocked).toBe(true);
    expect(record.timeToBlockExpire).toBe(46);
  });

  it('lets requests through when Redis is unavailable', async () => {
    const { storage } = storageReturning(new Error('ECONNREFUSED'));

    const record = await storage.increment('client-hash', 60_000, 10, 60_000, 'auth');

    expect(record).toMatchObject({ isBlocked: false, totalHits: 0 });
  });
});
