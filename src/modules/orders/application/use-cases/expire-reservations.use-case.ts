import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  INVENTORY_PORT,
  type InventoryPort,
} from '../../../inventory/public/inventory.port.js';
import {
  PROMOTIONS_PORT,
  type PromotionsPort,
} from '../../../promotions/public/promotions.port.js';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '../../../../shared/application/transaction.js';
import { OrderStatusNotificationService } from '../services/order-status-notification.service.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';

@Injectable()
export class ExpireReservationsUseCase {
  private readonly logger = new Logger(ExpireReservationsUseCase.name);

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(INVENTORY_PORT) private readonly inventory: InventoryPort,
    @Inject(PROMOTIONS_PORT) private readonly promotions: PromotionsPort,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
    private readonly notifications: OrderStatusNotificationService,
  ) {}

  async execute(): Promise<number> {
    const orderIds = await this.inventory.findExpiredReservationOrderIds(
      new Date(),
    );
    let cancelled = 0;
    for (const orderId of orderIds) {
      const expired = await this.transactions.run(async (tx) => {
        const order = await this.orders.findByIdWithin(orderId, tx);
        if (!order || order.status !== 'PENDING_PAYMENT') {
          return null;
        }
        order.cancel();
        await this.inventory.releaseReservation(orderId, tx);
        await this.promotions.releaseRedemption(orderId, tx);
        await this.orders.setStatus(orderId, order.status, tx);
        return order;
      });
      if (expired) {
        cancelled += 1;
        await this.notifications.notifyCustomer(expired);
      }
    }
    if (cancelled > 0) {
      this.logger.log(`Cancelled ${cancelled} expired unpaid order(s)`);
    }
    return cancelled;
  }
}
