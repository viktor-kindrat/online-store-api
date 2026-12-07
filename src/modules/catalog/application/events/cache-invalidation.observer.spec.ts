import { describe, expect, it, vi } from 'vitest';
import type { CacheStore } from '../../../../infrastructure/cache/cache.port.js';
import {
  CATALOG_CATEGORIES_KEY,
  CATALOG_PRODUCTS_GENERATION_KEY,
} from './catalog-cache-keys.js';
import { CacheInvalidationObserver } from './cache-invalidation.observer.js';

function fakeCache(): CacheStore {
  return {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
    del: vi.fn().mockResolvedValue(undefined),
    increment: vi.fn().mockResolvedValue(1),
  };
}

describe('CacheInvalidationObserver', () => {
  it('bumps the product generation on a product change', async () => {
    const cache = fakeCache();
    const observer = new CacheInvalidationObserver(cache);

    await observer.handle({ kind: 'product' });

    expect(cache.increment).toHaveBeenCalledWith(
      CATALOG_PRODUCTS_GENERATION_KEY,
    );
    expect(cache.del).not.toHaveBeenCalled();
  });

  it('drops the categories cache on a category change', async () => {
    const cache = fakeCache();
    const observer = new CacheInvalidationObserver(cache);

    await observer.handle({ kind: 'category' });

    expect(cache.del).toHaveBeenCalledWith(CATALOG_CATEGORIES_KEY);
    expect(cache.increment).not.toHaveBeenCalled();
  });
});
