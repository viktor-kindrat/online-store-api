import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  USER_DIRECTORY,
  type UserDirectory,
} from '../../../identity/public/index.js';
import {
  ORDER_STATUS_NOTIFIER,
  isNotifiableOrderStatus,
  type OrderStatusNotifier,
} from '../../../notifications/public/index.js';
import type { Order } from '../../domain/entities/order.js';

@Injectable()
export class OrderStatusNotificationService {
  private readonly logger = new Logger(OrderStatusNotificationService.name);

  constructor(
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(ORDER_STATUS_NOTIFIER)
    private readonly notifier: OrderStatusNotifier,
  ) {}

  async notifyCustomer(order: Order): Promise<void> {
    const status = order.status;
    if (!isNotifiableOrderStatus(status)) {
      return;
    }
    try {
      const customer = await this.users.findContact(order.customerId);
      if (!customer) {
        return;
      }
      await this.notifier.sendOrderStatus({
        email: customer.email,
        orderNumber: order.number.toString(),
        status,
        lines: order.items.map((item) => ({
          name: item.productName,
          quantity: item.quantity,
          unitPriceMinor: item.unitPriceMinor,
          lineTotalMinor: item.lineTotalMinor,
        })),
        totalMinor: order.totalMinor,
      });
    } catch (error) {
      this.logger.error(
        `Status email for order ${order.id} (${status}) failed`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
