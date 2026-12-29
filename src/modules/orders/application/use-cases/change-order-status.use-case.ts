import { Inject, Injectable } from '@nestjs/common';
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
import { InvalidOrderTransitionError } from '../../domain/errors/invalid-order-transition.error.js';
import { OrderNotFoundError } from '../../domain/errors/order-not-found.error.js';
import type { OrderStatus } from '../../domain/order-status.js';
import { OrderStatusNotificationService } from '../services/order-status-notification.service.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';
import { toOrderView, type OrderView } from '../results/order-view.js';
import { OrderMediaUrlNormalizer } from '../services/order-media-url.normalizer.js';

export interface ChangeOrderStatusCommand {
  orderId: string;
  status: OrderStatus;
}

@Injectable()
export class ChangeOrderStatusUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(INVENTORY_PORT) private readonly inventory: InventoryPort,
    @Inject(PROMOTIONS_PORT) private readonly promotions: PromotionsPort,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
    private readonly notifications: OrderStatusNotificationService,
    private readonly media: OrderMediaUrlNormalizer,
  ) {}

  async execute(command: ChangeOrderStatusCommand): Promise<OrderView> {
    if (command.status === 'PAID') {
      throw new InvalidOrderTransitionError();
    }
    const order = await this.transactions.run(async (tx) => {
      const locked = await this.orders.findByIdWithin(command.orderId, tx);
      if (!locked) {
        throw new OrderNotFoundError();
      }
      const cancelling = command.status === 'CANCELLED';
      if (cancelling && locked.hasCapturedPayment()) {
        throw new InvalidOrderTransitionError();
      }
      locked.changeStatus(command.status);
      if (cancelling) {
        await this.inventory.releaseReservation(locked.id, tx);
        await this.promotions.releaseRedemption(locked.id, tx);
      }
      await this.orders.setStatus(locked.id, locked.status, tx);
      return locked;
    });
    await this.notifications.notifyCustomer(order);
    return toOrderView(order, this.media);
  }
}
