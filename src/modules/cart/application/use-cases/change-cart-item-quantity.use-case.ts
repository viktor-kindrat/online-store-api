import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_READER,
  type CatalogReader,
} from '../../../catalog/public/catalog-reader.port.js';
import { CartItemNotFoundError } from '../../domain/errors/cart-item-not-found.error.js';
import { ProductUnavailableError } from '../../domain/errors/product-unavailable.error.js';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../ports/cart.repository.port.js';
import type { CartView } from '../results/cart-view.js';
import { CartViewBuilder } from '../services/cart-view.builder.js';

export interface ChangeCartItemQuantityCommand {
  customerId: string;
  itemId: string;
  quantity: number;
}

@Injectable()
export class ChangeCartItemQuantityUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(CATALOG_READER) private readonly catalog: CatalogReader,
    private readonly viewBuilder: CartViewBuilder,
  ) {}

  async execute(command: ChangeCartItemQuantityCommand): Promise<CartView> {
    const cart = await this.carts.findByCustomerId(command.customerId);
    if (!cart) {
      throw new CartItemNotFoundError();
    }
    const item = cart.findItem(command.itemId);
    const product = await this.catalog.getActiveProduct(item.productId);
    if (!product) {
      throw new ProductUnavailableError();
    }
    cart.changeItemQuantity(command.itemId, command.quantity, product.maxPerOrder);
    await this.carts.save(cart);
    return this.viewBuilder.build(cart);
  }
}
