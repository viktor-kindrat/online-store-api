import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CACHE_STORE,
  type CacheStore,
} from '../../../../infrastructure/cache/cache.port.js';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { CATALOG_CATEGORIES_KEY } from '../events/catalog-cache-keys.js';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from '../ports/category.repository.port.js';
import { toCategoryView, type CategoryView } from '../results/catalog-views.js';

@Injectable()
export class ListCategoriesUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: CategoryRepository,
    @Inject(CACHE_STORE) private readonly cache: CacheStore,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async execute(): Promise<CategoryView[]> {
    const cached = await this.cache.get<CategoryView[]>(CATALOG_CATEGORIES_KEY);
    if (cached) {
      return cached;
    }
    const categories = await this.categories.listAll();
    const views = categories.map(toCategoryView);
    await this.cache.set(
      CATALOG_CATEGORIES_KEY,
      views,
      this.config.get('CATALOG_CATEGORIES_TTL', { infer: true }),
    );
    return views;
  }
}
