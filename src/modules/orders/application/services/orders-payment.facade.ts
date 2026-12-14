import { Inject, Injectable } from '@nestjs/common';
import {
  INVENTORY_PORT,
  type InventoryPort,
} from '../../../inventory/public/inventory.port.js';
import {
  PROMOTIONS_PORT,
  type PromotionsPort,
} from '../../../promotions/public/promotions.port.js';
import type { TransactionContext } from '../../../../shared/application/transaction.js';
import { OrderNotFoundError } from '../../domain/errors/order-not-found.error.js';
import type {
  MarkPaidOutcome,
  OrderPaymentView,
  OrderReceiptView,
  OrdersPort,
} from '../../public/orders.port.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';

@Injectable()
export class OrdersPaymentFacade implements OrdersPort {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(INVENTORY_PORT) private readonly inventory: InventoryPort,
    @Inject(PROMOTIONS_PORT) private readonly promotions: PromotionsPort,
  ) {}

  async getForPayment(orderId: string): Promise<OrderPaymentView | null> {
    const order = await this.orders.findById(orderId);
    return order
      ? {
          id: order.id,
          number: order.number.toString(),
          customerId: order.customerId,
          amountMinor: order.totalMinor,
          status: order.status,
          cancellable: order.canBeCancelled(),
        }
      : null;
  }

  async getReceipt(orderId: string): Promise<OrderReceiptView | null> {
    const order = await this.orders.findById(orderId);
    return order
      ? {
          id: order.id,
          number: order.number.toString(),
          customerId: order.customerId,
          lines: order.items.map((item) => ({
            name: item.productName,
            quantity: item.quantity,
            unitPriceMinor: item.unitPriceMinor,
            lineTotalMinor: item.lineTotalMinor,
          })),
          subtotalMinor: order.subtotalMinor,
          discountMinor: order.discountMinor,
          deliveryFeeMinor: order.deliveryFeeMinor,
          totalMinor: order.totalMinor,
        }
      : null;
  }

  async markPaid(
    orderId: string,
    tx: TransactionContext,
  ): Promise<MarkPaidOutcome> {
    const order = await this.orders.findByIdWithin(orderId, tx);
    if (!order) {
      throw new OrderNotFoundError();
    }
    if (order.status === 'CANCELLED') {
      return 'CANCELLED';
    }
    if (order.status !== 'PENDING_PAYMENT') {
      return 'ALREADY_PAID';
    }
    order.markPaid(new Date());
    await this.orders.recordPayment(order, tx);
    await this.promotions.confirmRedemption(order.id, tx);
    return 'PAID';
  }

  async cancel(orderId: string, tx: TransactionContext): Promise<void> {
    const order = await this.orders.findByIdWithin(orderId, tx);
    if (!order) {
      throw new OrderNotFoundError();
    }
    order.cancel();
    await this.inventory.releaseReservation(order.id, tx);
    await this.inventory.returnCommittedStock(order.id, tx);
    await this.promotions.releaseRedemption(order.id, tx);
    await this.orders.setStatus(order.id, order.status, tx);
  }
}
