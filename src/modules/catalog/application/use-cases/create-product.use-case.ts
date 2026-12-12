import { Inject, Injectable } from '@nestjs/common';
import { Product } from '../../domain/entities/product.js';
import { CategoryNotFoundError } from '../../domain/errors/category-not-found.error.js';
import type { ProductStatus } from '../../domain/product-status.js';
import { CatalogChangedPublisher } from '../events/catalog-changed.publisher.js';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from '../ports/category.repository.port.js';
import {
  PRODUCT_ATTRIBUTE_REPOSITORY,
  type ProductAttributeInput,
  type ProductAttributeRepository,
} from '../ports/product-attribute.repository.port.js';
import {
  RICH_TEXT_SANITIZER,
  type RichTextSanitizer,
} from '../ports/rich-text-sanitizer.port.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../ports/product.repository.port.js';
import { toProductView, type ProductView } from '../results/catalog-views.js';

export interface CreateProductCommand {
  categoryId: string;
  name: string;
  description: string;
  priceMinor: number;
  maxPerOrder?: number;
  status?: ProductStatus;
  attributes?: ProductAttributeInput[];
}

@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: CategoryRepository,
    @Inject(PRODUCT_ATTRIBUTE_REPOSITORY)
    private readonly attributes: ProductAttributeRepository,
    private readonly catalogChanged: CatalogChangedPublisher,
    @Inject(RICH_TEXT_SANITIZER)
    private readonly richText: RichTextSanitizer,
  ) {}

  async execute(command: CreateProductCommand): Promise<ProductView> {
    const category = await this.categories.findById(command.categoryId);
    if (!category) {
      throw new CategoryNotFoundError();
    }
    const product = Product.create({
      categoryId: command.categoryId,
      name: command.name,
      description: this.richText.sanitize(command.description),
      priceMinor: command.priceMinor,
      status: command.status ?? 'ACTIVE',
      ...(command.maxPerOrder !== undefined
        ? { maxPerOrder: command.maxPerOrder }
        : {}),
    });
    await this.products.save(product);
    if (command.attributes) {
      await this.attributes.replaceForProduct(product.id, command.attributes);
    }
    await this.catalogChanged.publish({ kind: 'product' });
    return toProductView(product);
  }
}
