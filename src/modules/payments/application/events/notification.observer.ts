import { Inject, Injectable } from '@nestjs/common';
import {
  USER_DIRECTORY,
  type UserDirectory,
} from '../../../identity/public/index.js';
import {
  ORDER_PAID_NOTIFIER,
  type OrderPaidNotifier,
} from '../../../notifications/public/index.js';
import { ORDERS_PORT, type OrdersPort } from '../../../orders/public/index.js';
import type { OrderPaidEvent, OrderPaidObserver } from './order-paid.event.js';

@Injectable()
export class NotificationObserver implements OrderPaidObserver {
  constructor(
    @Inject(ORDERS_PORT) private readonly orders: OrdersPort,
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(ORDER_PAID_NOTIFIER) private readonly notifier: OrderPaidNotifier,
  ) {}

  async handle(event: OrderPaidEvent): Promise<void> {
    const receipt = await this.orders.getReceipt(event.orderId);
    const customer = receipt
      ? await this.users.findContact(receipt.customerId)
      : null;
    if (!receipt || !customer) {
      return;
    }
    await this.notifier.sendOrderPaid({
      email: customer.email,
      orderNumber: receipt.number,
      lines: receipt.lines,
      subtotalMinor: receipt.subtotalMinor,
      discountMinor: receipt.discountMinor,
      deliveryFeeMinor: receipt.deliveryFeeMinor,
      totalMinor: event.amountMinor,
    });
  }
}
