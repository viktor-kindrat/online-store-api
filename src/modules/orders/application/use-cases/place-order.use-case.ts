import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  CATALOG_READER,
  type CatalogReader,
} from '../../../catalog/public/catalog-reader.port.js';
import {
  CART_READER,
  CART_WRITER,
  type CartReader,
  type CartWriter,
} from '../../../cart/public/cart-access.port.js';
import {
  INVENTORY_PORT,
  type InventoryPort,
  type ReservationItem,
} from '../../../inventory/public/inventory.port.js';
import {
  PROMOTIONS_PORT,
  type PromotionsPort,
} from '../../../promotions/public/promotions.port.js';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '../../../../shared/application/transaction.js';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';
import { DeliveryFeeResolver } from '../services/delivery-fee.resolver.js';
import { Order } from '../../domain/entities/order.js';
import { OrderItem } from '../../domain/entities/order-item.js';
import { EmptyCartError } from '../../domain/errors/empty-cart.error.js';
import { ProductUnavailableError } from '../../domain/errors/product-unavailable.error.js';
import { assertItemQuantityWithinLimit } from '../../domain/order-limits.js';
import type { ShippingAddress } from '../../domain/shipping-address.js';
import {
  assertShippingAddressForMethod,
  shippingAddressForMethod,
} from '../../domain/shipping-address-requirements.js';
import {
  ORDER_NUMBER_GENERATOR,
  type OrderNumberGenerator,
} from '../ports/order-number.generator.port.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';
import { toOrderView, type OrderView } from '../results/order-view.js';
import { OrderMediaUrlNormalizer } from '../services/order-media-url.normalizer.js';

export interface PlaceOrderCommand {
  customerId: string;
  deliveryMethod: DeliveryMethodCode;
  shippingAddress?: ShippingAddress;
  promoCode?: string;
}

@Injectable()
export class PlaceOrderUseCase {
  constructor(
    @Inject(CART_READER) private readonly cartReader: CartReader,
    @Inject(CART_WRITER) private readonly cartWriter: CartWriter,
    @Inject(CATALOG_READER) private readonly catalog: CatalogReader,
    @Inject(INVENTORY_PORT) private readonly inventory: InventoryPort,
    @Inject(PROMOTIONS_PORT) private readonly promotions: PromotionsPort,
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(ORDER_NUMBER_GENERATOR)
    private readonly orderNumbers: OrderNumberGenerator,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
    private readonly deliveryFees: DeliveryFeeResolver,
    private readonly media: OrderMediaUrlNormalizer,
  ) {}

  async execute(command: PlaceOrderCommand): Promise<OrderView> {
    const lines = await this.cartReader.getItems(command.customerId);
    if (lines.length === 0) {
      throw new EmptyCartError();
    }

    const providedAddress = command.shippingAddress ?? {};
    assertShippingAddressForMethod(command.deliveryMethod, providedAddress);
    const shippingAddress = shippingAddressForMethod(
      command.deliveryMethod,
      providedAddress,
    );

    const items: OrderItem[] = [];
    let subtotalMinor = 0;
    for (const line of lines) {
      const product = await this.catalog.getActiveProduct(line.productId);
      if (!product) {
        throw new ProductUnavailableError();
      }
      assertItemQuantityWithinLimit(
        product.id,
        line.quantity,
        product.maxPerOrder,
      );
      const item = new OrderItem(
        randomUUID(),
        product.id,
        product.name,
        product.priceMinor,
        line.quantity,
        product.primaryImageUrl,
      );
      items.push(item);
      subtotalMinor += item.lineTotalMinor;
    }

    let discountMinor = 0;
    let promotionId: string | null = null;
    if (command.promoCode) {
      const evaluation = await this.promotions.evaluate(
        command.promoCode,
        subtotalMinor,
      );
      discountMinor = evaluation.discountMinor;
      promotionId = evaluation.promotionId;
    }

    const order = Order.create({
      number: await this.orderNumbers.next(),
      customerId: command.customerId,
      items,
      subtotalMinor,
      discountMinor,
      deliveryMethod: command.deliveryMethod,
      deliveryFeeMinor: await this.deliveryFees.feeFor(command.deliveryMethod),
      shippingAddress,
      promotionId,
    });

    const reservationItems: ReservationItem[] = items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    await this.transactions.run(async (tx) => {
      await this.inventory.reserveItems(order.id, reservationItems, tx);
      await this.orders.create(order, tx);
      if (promotionId) {
        await this.promotions.reserveRedemption(promotionId, order.id, tx);
      }
      await this.cartWriter.clear(command.customerId, tx);
    });

    return toOrderView(order, this.media);
  }
}
