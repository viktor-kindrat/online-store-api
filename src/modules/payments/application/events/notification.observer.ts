import { Inject, Injectable } from '@nestjs/common';
import { USER_DIRECTORY, type UserDirectory } from '../../../identity/public/index.js';
import {
  ORDER_PAID_NOTIFIER,
  type OrderPaidNotifier,
} from '../../../notifications/public/index.js';
import { ORDERS_PORT, type OrdersPort } from '../../../orders/public/index.js';
import type {
  OrderPaidEvent,
  OrderPaidObserver,
} from './order-paid.event.js';

@Injectable()
export class NotificationObserver implements OrderPaidObserver {
  constructor(
    @Inject(ORDERS_PORT) private readonly orders: OrdersPort,
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(ORDER_PAID_NOTIFIER) private readonly notifier: OrderPaidNotifier,
  ) {}

  async handle(event: OrderPaidEvent): Promise<void> {
    const order = await this.orders.getForPayment(event.orderId);
    const customer = order ? await this.users.findContact(order.customerId) : null;
    if (!order || !customer) {
      return;
    }
    await this.notifier.sendOrderPaid({
      email: customer.email,
      orderNumber: order.number,
      totalMinor: event.amountMinor,
    });
  }
}
