import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_STORE,
  type CacheStore,
} from '../../../../infrastructure/cache/cache.port.js';
import {
  CATALOG_CATEGORIES_KEY,
  CATALOG_PRODUCTS_GENERATION_KEY,
} from './catalog-cache-keys.js';
import type {
  CatalogChangedEvent,
  CatalogChangedObserver,
} from './catalog-changed.event.js';

@Injectable()
export class CacheInvalidationObserver implements CatalogChangedObserver {
  constructor(@Inject(CACHE_STORE) private readonly cache: CacheStore) {}

  async handle(event: CatalogChangedEvent): Promise<void> {
    if (event.kind === 'product') {
      await this.cache.increment(CATALOG_PRODUCTS_GENERATION_KEY);
      return;
    }
    await this.cache.del(CATALOG_CATEGORIES_KEY);
  }
}
