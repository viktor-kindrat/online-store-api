import { randomUUID } from 'node:crypto';
import { CATALOG_LIMITS } from '../catalog.constants.js';
import { InvalidProductOrderLimitError } from '../errors/invalid-product-order-limit.error.js';
import { InvalidProductPriceError } from '../errors/invalid-product-price.error.js';
import type { ProductStatus } from '../product-status.js';

export interface CreateProductInput {
  categoryId: string;
  name: string;
  description: string;
  priceMinor: number;
  status: ProductStatus;
  maxPerOrder?: number;
}

export interface UpdateProductInput {
  categoryId?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  priceMinor?: number | undefined;
  status?: ProductStatus | undefined;
  maxPerOrder?: number | undefined;
}

export class Product {
  constructor(
    public readonly id: string,
    public categoryId: string,
    public name: string,
    public description: string,
    public priceMinor: number,
    public status: ProductStatus,
    public maxPerOrder: number,
  ) {}

  static create(input: CreateProductInput): Product {
    Product.assertPrice(input.priceMinor);
    const maxPerOrder =
      input.maxPerOrder ?? CATALOG_LIMITS.DEFAULT_MAX_PER_ORDER;
    Product.assertMaxPerOrder(maxPerOrder);
    return new Product(
      randomUUID(),
      input.categoryId,
      input.name,
      input.description,
      input.priceMinor,
      input.status,
      maxPerOrder,
    );
  }

  update(input: UpdateProductInput): void {
    if (input.priceMinor !== undefined) {
      Product.assertPrice(input.priceMinor);
      this.priceMinor = input.priceMinor;
    }
    if (input.categoryId !== undefined) {
      this.categoryId = input.categoryId;
    }
    if (input.name !== undefined) {
      this.name = input.name;
    }
    if (input.description !== undefined) {
      this.description = input.description;
    }
    if (input.status !== undefined) {
      this.status = input.status;
    }
    if (input.maxPerOrder !== undefined) {
      Product.assertMaxPerOrder(input.maxPerOrder);
      this.maxPerOrder = input.maxPerOrder;
    }
  }

  archive(): void {
    this.status = 'ARCHIVED';
  }

  private static assertPrice(priceMinor: number): void {
    if (priceMinor < 0) {
      throw new InvalidProductPriceError();
    }
  }

  private static assertMaxPerOrder(maxPerOrder: number): void {
    if (
      !Number.isInteger(maxPerOrder) ||
      maxPerOrder < 1 ||
      maxPerOrder > CATALOG_LIMITS.MAX_PER_ORDER
    ) {
      throw new InvalidProductOrderLimitError();
    }
  }
}
