import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '../../../../shared/application/transaction.js';
import {
  USER_DIRECTORY,
  type UserDirectory,
} from '../../../identity/public/index.js';
import {
  ORDER_STATUS_NOTIFIER,
  type OrderStatusNotifier,
} from '../../../notifications/public/index.js';
import {
  ORDERS_PORT,
  type OrderPaymentView,
  type OrdersPort,
} from '../../../orders/public/index.js';
import type { Payment } from '../../domain/entities/payment.js';
import { OrderNotCancellableError } from '../../domain/errors/order-not-cancellable.error.js';
import { PaymentTargetNotFoundError } from '../../domain/errors/payment-target-not-found.error.js';
import {
  PAYMENT_PROVIDER_FACTORY,
  type PaymentProviderFactory,
} from '../ports/payment-provider.port.js';
import {
  PAYMENT_REPOSITORY,
  type PaymentRepository,
} from '../ports/payment.repository.port.js';
import type { OrderCancellationView } from '../results/payment-views.js';

export interface CancelOrderCommand {
  orderId: string;
  customerId: string;
}

@Injectable()
export class CancelOrderUseCase {
  private readonly logger = new Logger(CancelOrderUseCase.name);

  constructor(
    @Inject(ORDERS_PORT) private readonly orders: OrdersPort,
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(PAYMENT_PROVIDER_FACTORY)
    private readonly providerFactory: PaymentProviderFactory,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(ORDER_STATUS_NOTIFIER)
    private readonly notifier: OrderStatusNotifier,
  ) {}

  async execute(command: CancelOrderCommand): Promise<OrderCancellationView> {
    const order = await this.orders.getForPayment(command.orderId);
    if (!order || order.customerId !== command.customerId) {
      throw new PaymentTargetNotFoundError();
    }
    return this.cancel(order);
  }

  async executeAsAdmin(orderId: string): Promise<OrderCancellationView> {
    const order = await this.orders.getForPayment(orderId);
    if (!order) {
      throw new PaymentTargetNotFoundError();
    }
    return this.cancel(order);
  }

  private async cancel(
    order: OrderPaymentView,
  ): Promise<OrderCancellationView> {
    if (!order.cancellable) {
      throw new OrderNotCancellableError();
    }
    const refundedMinor = await this.transactions.run(async (tx) => {
      await this.orders.cancel(order.id, tx);
      const payment = await this.payments.findByOrderIdWithin(order.id, tx);
      if (!payment?.isCaptured()) {
        return 0;
      }
      await this.refund(payment);
      await this.payments.saveWithin(payment, tx);
      return payment.amountMinor;
    });
    await this.notifyCustomer(order, refundedMinor);
    return { orderId: order.id, status: 'CANCELLED', refundedMinor };
  }

  private async notifyCustomer(
    order: OrderPaymentView,
    refundedMinor: number,
  ): Promise<void> {
    try {
      const [customer, receipt] = await Promise.all([
        this.users.findContact(order.customerId),
        this.orders.getReceipt(order.id),
      ]);
      if (!customer || !receipt) {
        return;
      }
      await this.notifier.sendOrderStatus({
        email: customer.email,
        orderNumber: order.number,
        status: 'CANCELLED',
        lines: receipt.lines,
        totalMinor: receipt.totalMinor,
        refundedMinor,
      });
    } catch (error) {
      this.logger.error(
        `Cancellation email for order ${order.id} failed`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async refund(payment: Payment): Promise<void> {
    const provider = this.providerFactory.create(payment.provider);
    await provider.refund({
      providerReference: payment.capturedReference(),
      amountMinor: payment.amountMinor,
    });
    payment.markRefunded();
  }
}
