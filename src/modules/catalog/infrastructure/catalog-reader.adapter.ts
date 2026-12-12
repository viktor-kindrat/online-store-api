import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MEDIA_URL_RESOLVER,
  type MediaUrlResolver,
} from '../application/ports/media-url.resolver.port.js';
import {
  PRODUCT_IMAGE_REPOSITORY,
  type ProductImageRepository,
} from '../application/ports/product-image.repository.port.js';
import { mediaUrlForImage } from '../application/results/catalog-views.js';
import type {
  CatalogProductSnapshot,
  CatalogReader,
} from '../public/catalog-reader.port.js';
import { ProductOrmEntity } from './persistence/product.orm-entity.js';

@Injectable()
export class CatalogReaderAdapter implements CatalogReader {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly products: Repository<ProductOrmEntity>,
    @Inject(PRODUCT_IMAGE_REPOSITORY)
    private readonly images: ProductImageRepository,
    @Inject(MEDIA_URL_RESOLVER)
    private readonly mediaUrls: MediaUrlResolver,
  ) {}

  async getActiveProduct(
    productId: string,
  ): Promise<CatalogProductSnapshot | null> {
    const row = await this.products.findOne({
      where: { id: productId, status: 'ACTIVE' },
    });
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      name: row.name,
      priceMinor: row.priceMinor,
      maxPerOrder: row.maxPerOrder,
      primaryImageUrl: await this.primaryImageUrlOf(row.id),
    };
  }

  private async primaryImageUrlOf(productId: string): Promise<string | null> {
    const primary = await this.images.findPrimaryByProductIds([productId]);
    const image = primary.get(productId);
    return image
      ? this.mediaUrls.resolve(image.objectKey, mediaUrlForImage(image.id))
      : null;
  }
}
