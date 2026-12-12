import { describe, expect, it, vi } from 'vitest';
import type { CacheStore } from '../../../../infrastructure/cache/cache.port.js';
import {
  CATALOG_CATEGORIES_KEY,
  CATALOG_PRODUCTS_GENERATION_KEY,
} from './catalog-cache-keys.js';
import { CacheInvalidationObserver } from './cache-invalidation.observer.js';

function fakeCache() {
  const del = vi.fn<CacheStore['del']>().mockResolvedValue(undefined);
  const increment = vi.fn<CacheStore['increment']>().mockResolvedValue(1);
  const cache: CacheStore = {
    get: <T>(): Promise<T | null> => Promise.resolve(null),
    set: vi.fn<CacheStore['set']>().mockResolvedValue(undefined),
    del,
    increment,
  };
  return { cache, del, increment };
}

describe('CacheInvalidationObserver', () => {
  it('bumps the product generation on a product change', async () => {
    const { cache, del, increment } = fakeCache();
    const observer = new CacheInvalidationObserver(cache);

    await observer.handle({ kind: 'product' });

    expect(increment).toHaveBeenCalledWith(
      CATALOG_PRODUCTS_GENERATION_KEY,
    );
    expect(del).not.toHaveBeenCalled();
  });

  it('drops the categories cache on a category change', async () => {
    const { cache, del, increment } = fakeCache();
    const observer = new CacheInvalidationObserver(cache);

    await observer.handle({ kind: 'category' });

    expect(del).toHaveBeenCalledWith(CATALOG_CATEGORIES_KEY);
    expect(increment).not.toHaveBeenCalled();
  });
});
