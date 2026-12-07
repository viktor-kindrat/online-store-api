import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { CacheStore } from '../../../../infrastructure/cache/cache.port.js';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { Category } from '../../domain/entities/category.js';
import type { CategoryRepository } from '../ports/category.repository.port.js';
import { ListCategoriesUseCase } from './list-categories.use-case.js';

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
  return { get: () => 300 } as unknown as ConfigService<Env, true>;
}

describe('ListCategoriesUseCase', () => {
  it('queries the repository on a miss and serves the next call from cache', async () => {
    const categories = {
      findById: vi.fn(),
      findBySlug: vi.fn(),
      listAll: vi.fn().mockResolvedValue([Category.create('Shirts', 'shirts')]),
      save: vi.fn(),
    } satisfies CategoryRepository;
    const useCase = new ListCategoriesUseCase(categories, memoryCache(), config());

    const first = await useCase.execute();
    const second = await useCase.execute();

    expect(first).toEqual(second);
    expect(categories.listAll).toHaveBeenCalledTimes(1);
  });
});
