import type { CacheStore } from './cache.port.js';

export class NullCacheStore implements CacheStore {
  async get<T>(): Promise<T | null> {
    return null;
  }

  async set(): Promise<void> {}

  async del(): Promise<void> {}

  async increment(): Promise<number> {
    return 0;
  }
}
