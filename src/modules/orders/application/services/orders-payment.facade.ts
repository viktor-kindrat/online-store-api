import { Inject, Injectable } from '@nestjs/common';
import {
  INVENTORY_PORT,
  type InventoryPort,
} from '../../../inventory/public/inventory.port.js';
import type { TransactionContext } from '../../../../shared/application/transaction.js';
import { OrderNotFoundError } from '../../domain/errors/order-not-found.error.js';
import type {
  MarkPaidOutcome,
  OrderPaymentView,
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
  ) {}

  async getForPayment(orderId: string): Promise<OrderPaymentView | null> {
    const order = await this.orders.findById(orderId);
    return order
      ? {
          id: order.id,
          customerId: order.customerId,
          amountMinor: order.totalMinor,
          status: order.status,
          cancellable: order.canBeCancelled(),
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
    order.markPaid();
    await this.orders.setStatus(order.id, order.status, tx);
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
    await this.orders.setStatus(order.id, order.status, tx);
  }
}
