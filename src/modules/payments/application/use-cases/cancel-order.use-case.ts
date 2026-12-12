import { Inject, Injectable } from '@nestjs/common';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '../../../../shared/application/transaction.js';
import { ORDERS_PORT, type OrdersPort } from '../../../orders/public/index.js';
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
  constructor(
    @Inject(ORDERS_PORT) private readonly orders: OrdersPort,
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(PAYMENT_PROVIDER_FACTORY)
    private readonly providerFactory: PaymentProviderFactory,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
  ) {}

  async execute(command: CancelOrderCommand): Promise<OrderCancellationView> {
    const order = await this.orders.getForPayment(command.orderId);
    if (!order || order.customerId !== command.customerId) {
      throw new PaymentTargetNotFoundError();
    }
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
    return { orderId: order.id, status: 'CANCELLED', refundedMinor };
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
