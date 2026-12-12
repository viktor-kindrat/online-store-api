import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { detectImageFormat } from '../../domain/image-format.js';
import { ProductImage } from '../../domain/entities/product-image.js';
import { InvalidProductImageError } from '../../domain/errors/invalid-product-image.error.js';
import { ProductNotFoundError } from '../../domain/errors/product-not-found.error.js';
import { CatalogChangedPublisher } from '../events/catalog-changed.publisher.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../ports/product.repository.port.js';
import {
  MEDIA_URL_RESOLVER,
  type MediaUrlResolver,
} from '../ports/media-url.resolver.port.js';
import {
  PRODUCT_IMAGE_REPOSITORY,
  type ProductImageRepository,
} from '../ports/product-image.repository.port.js';
import { STORAGE_PORT, type StoragePort } from '../ports/storage.port.js';
import {
  mediaUrlForImage,
  toProductImageView,
  type ProductImageView,
} from '../results/catalog-views.js';

export interface AddProductImageCommand {
  productId: string;
  buffer: Buffer;
}

@Injectable()
export class AddProductImageUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(PRODUCT_IMAGE_REPOSITORY)
    private readonly images: ProductImageRepository,
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
    @Inject(MEDIA_URL_RESOLVER)
    private readonly mediaUrls: MediaUrlResolver,
    private readonly catalogChanged: CatalogChangedPublisher,
  ) {}

  async execute(command: AddProductImageCommand): Promise<ProductImageView> {
    const format = detectImageFormat(command.buffer);
    if (!format) {
      throw new InvalidProductImageError();
    }
    const product = await this.products.findById(command.productId);
    if (!product) {
      throw new ProductNotFoundError();
    }
    const objectKey = `products/${command.productId}/${randomUUID()}${format.extension}`;
    await this.storage.put(objectKey, command.buffer, format.contentType);
    const sortOrder = await this.images.countByProduct(command.productId);
    const image = ProductImage.create(command.productId, objectKey, sortOrder);
    await this.images.save(image);
    await this.catalogChanged.publish({ kind: 'product' });
    return toProductImageView(
      image,
      this.mediaUrls.resolve(image.objectKey, mediaUrlForImage(image.id)),
    );
  }
}
