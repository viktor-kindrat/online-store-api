import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { CacheStore } from '../../../../infrastructure/cache/cache.port.js';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { CATALOG_PRODUCTS_GENERATION_KEY } from '../events/catalog-cache-keys.js';
import type { MediaUrlResolver } from '../ports/media-url.resolver.port.js';
import type { ProductImageRepository } from '../ports/product-image.repository.port.js';
import type { ProductRepository } from '../ports/product.repository.port.js';
import { ListProductsUseCase } from './list-products.use-case.js';

function memoryCache(): CacheStore {
  const store = new Map<string, unknown>();
  return {
    get: async <T>(key: string): Promise<T | null> =>
      store.has(key) ? (store.get(key) as T) : null,
    set: async (key, value): Promise<void> => {
      store.set(key, value);
    },
    del: async (key): Promise<void> => {
      store.delete(key);
    },
    increment: async (key): Promise<number> => {
      const next = ((store.get(key) as number | undefined) ?? 0) + 1;
      store.set(key, next);
      return next;
    },
  };
}

function config(): ConfigService<Env, true> {
  return { get: () => 120 } as unknown as ConfigService<Env, true>;
}

const images = {
  findPrimaryByProductIds: vi.fn().mockResolvedValue(new Map()),
} as unknown as ProductImageRepository;

const mediaUrls = {
  resolve: vi.fn(),
} as unknown as MediaUrlResolver;

function productsRepo() {
  const list = vi.fn<ProductRepository['list']>().mockResolvedValue({ items: [], total: 0 });
  return { repository: { list } as unknown as ProductRepository, list };
}

describe('ListProductsUseCase', () => {
  it('serves an identical second request from cache', async () => {
    const { repository: products, list } = productsRepo();
    const useCase = new ListProductsUseCase(
      products,
      images,
      mediaUrls,
      memoryCache(),
      config(),
    );

    await useCase.execute({ page: 1, limit: 12 });
    await useCase.execute({ page: 1, limit: 12 });

    expect(list).toHaveBeenCalledTimes(1);
  });

  it('re-queries after the product generation is bumped', async () => {
    const { repository: products, list } = productsRepo();
    const cache = memoryCache();
    const useCase = new ListProductsUseCase(
      products,
      images,
      mediaUrls,
      cache,
      config(),
    );

    await useCase.execute({ page: 1, limit: 12 });
    await cache.increment(CATALOG_PRODUCTS_GENERATION_KEY);
    await useCase.execute({ page: 1, limit: 12 });

    expect(list).toHaveBeenCalledTimes(2);
  });
});
