import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CACHE_STORE,
  type CacheStore,
} from '../../../../infrastructure/cache/cache.port.js';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import {
  buildPaginatedResult,
  type PaginatedResult,
} from '../../../../shared/application/pagination.js';
import {
  CATALOG_PRODUCTS_GENERATION_KEY,
  productListCacheKey,
} from '../events/catalog-cache-keys.js';
import {
  MEDIA_URL_RESOLVER,
  type MediaUrlResolver,
} from '../ports/media-url.resolver.port.js';
import {
  PRODUCT_IMAGE_REPOSITORY,
  type ProductImageRepository,
} from '../ports/product-image.repository.port.js';
import {
  PRODUCT_REPOSITORY,
  type ProductListFilter,
  type ProductRepository,
} from '../ports/product.repository.port.js';
import {
  mediaUrlForImage,
  toProductView,
  type ProductView,
} from '../results/catalog-views.js';

export interface ListProductsQuery {
  page: number;
  limit: number;
  categoryId?: string;
  search?: string;
  sortBy?: ProductListFilter['sortBy'];
  sortOrder?: ProductListFilter['sortOrder'];
}

export interface ListProductsOptions {
  includeAllStatuses?: boolean;
}

@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(PRODUCT_IMAGE_REPOSITORY)
    private readonly images: ProductImageRepository,
    @Inject(MEDIA_URL_RESOLVER)
    private readonly mediaUrls: MediaUrlResolver,
    @Inject(CACHE_STORE) private readonly cache: CacheStore,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async execute(
    query: ListProductsQuery,
    options: ListProductsOptions = {},
  ): Promise<PaginatedResult<ProductView>> {
    const filter: ProductListFilter = {
      page: query.page,
      limit: query.limit,
    };
    if (!options.includeAllStatuses) {
      filter.status = 'ACTIVE';
    }
    if (query.categoryId !== undefined) {
      filter.categoryId = query.categoryId;
    }
    if (query.search !== undefined) {
      filter.search = query.search;
    }
    if (query.sortBy !== undefined) {
      filter.sortBy = query.sortBy;
    }
    if (query.sortOrder !== undefined) {
      filter.sortOrder = query.sortOrder;
    }

    const generation =
      (await this.cache.get<number>(CATALOG_PRODUCTS_GENERATION_KEY)) ?? 0;
    const cacheKey = productListCacheKey(generation, this.fingerprint(filter));
    const cached = await this.cache.get<PaginatedResult<ProductView>>(cacheKey);
    if (cached) {
      return cached;
    }

    const page = await this.products.list(filter);
    const primaryImages = await this.images.findPrimaryByProductIds(
      page.items.map((product) => product.id),
    );
    const items = page.items.map((product) => {
      const image = primaryImages.get(product.id);
      return toProductView(
        product,
        image
          ? this.mediaUrls.resolve(image.objectKey, mediaUrlForImage(image.id))
          : null,
      );
    });
    const result = buildPaginatedResult(
      items,
      page.total,
      query.page,
      query.limit,
    );
    await this.cache.set(
      cacheKey,
      result,
      this.config.get('CATALOG_CACHE_TTL', { infer: true }),
    );
    return result;
  }

  private fingerprint(filter: ProductListFilter): string {
    return JSON.stringify([
      filter.status ?? 'ALL',
      filter.categoryId ?? '',
      filter.search ?? '',
      filter.sortBy ?? '',
      filter.sortOrder ?? '',
      filter.page,
      filter.limit,
    ]);
  }
}
