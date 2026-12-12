import { describe, expect, it, vi } from 'vitest';
import type {
  TransactionContext,
  TransactionManager,
} from '../../../../shared/application/transaction.js';
import type { OrderPaymentView, OrdersPort } from '../../../orders/public/index.js';
import { Payment } from '../../domain/entities/payment.js';
import { OrderNotCancellableError } from '../../domain/errors/order-not-cancellable.error.js';
import { PaymentRefundFailedError } from '../../domain/errors/payment-refund-failed.error.js';
import { PaymentTargetNotFoundError } from '../../domain/errors/payment-target-not-found.error.js';
import type {
  PaymentProvider,
  PaymentProviderFactory,
} from '../ports/payment-provider.port.js';
import type { PaymentRepository } from '../ports/payment.repository.port.js';
import { CancelOrderUseCase } from './cancel-order.use-case.js';

const TX = { brand: 'TransactionContext' } as TransactionContext;

function setup(order: OrderPaymentView | null, payment: Payment | null) {
  const orders = {
    getForPayment: vi.fn<OrdersPort['getForPayment']>().mockResolvedValue(order),
    markPaid: vi.fn<OrdersPort['markPaid']>(),
    cancel: vi.fn<OrdersPort['cancel']>().mockResolvedValue(undefined),
  };
  const payments = {
    findByOrderId: vi.fn<PaymentRepository['findByOrderId']>().mockResolvedValue(payment),
    findByProviderReference: vi.fn<PaymentRepository['findByProviderReference']>(),
    save: vi.fn<PaymentRepository['save']>(),
    saveWithin: vi.fn<PaymentRepository['saveWithin']>().mockResolvedValue(undefined),
  };
  const provider = {
    name: 'mock',
    createPayment: vi.fn<PaymentProvider['createPayment']>(),
    verifyWebhook: vi.fn<PaymentProvider['verifyWebhook']>(),
    refund: vi.fn<PaymentProvider['refund']>().mockResolvedValue(undefined),
  };
  const factory: PaymentProviderFactory = { create: () => provider };
  const transactions: TransactionManager = { run: (work) => work(TX) };
  const useCase = new CancelOrderUseCase(orders, payments, factory, transactions);
  return { useCase, orders, payments, provider };
}

function orderView(overrides: Partial<OrderPaymentView> = {}): OrderPaymentView {
  return {
    id: 'order-1',
    customerId: 'customer-1',
    amountMinor: 15000,
    status: 'PENDING_PAYMENT',
    cancellable: true,
    ...overrides,
  };
}

function capturedPayment(): Payment {
  const payment = Payment.create('order-1', 15000, 'mock');
  payment.addAttempt('ref-ok');
  payment.markSucceeded('ref-ok');
  return payment;
}

const command = { orderId: 'order-1', customerId: 'customer-1' };

describe('CancelOrderUseCase', () => {
  it('cancels an unpaid order without touching the payment provider', async () => {
    const pending = Payment.create('order-1', 15000, 'mock');
    pending.addAttempt('ref-failed');
    pending.markFailed('ref-failed');
    const { useCase, orders, payments, provider } = setup(orderView(), pending);

    const result = await useCase.execute(command);

    expect(result).toEqual({ orderId: 'order-1', status: 'CANCELLED', refundedMinor: 0 });
    expect(provider.refund).not.toHaveBeenCalled();
    expect(payments.saveWithin).not.toHaveBeenCalled();
    expect(orders.cancel).toHaveBeenCalledWith('order-1', TX);
  });

  it('refunds the captured payment before cancelling a paid order', async () => {
    const payment = capturedPayment();
    const { useCase, orders, payments, provider } = setup(
      orderView({ status: 'PAID' }),
      payment,
    );

    const result = await useCase.execute(command);

    expect(provider.refund).toHaveBeenCalledWith({
      providerReference: 'ref-ok',
      amountMinor: 15000,
    });
    expect(payment.status).toBe('REFUNDED');
    expect(payments.saveWithin).toHaveBeenCalledWith(payment, TX);
    expect(orders.cancel).toHaveBeenCalledWith('order-1', TX);
    expect(result.refundedMinor).toBe(15000);
  });

  it('keeps the order intact when the refund is declined', async () => {
    const payment = capturedPayment();
    const { useCase, orders, provider } = setup(orderView({ status: 'PAID' }), payment);
    provider.refund.mockRejectedValue(new PaymentRefundFailedError());

    await expect(useCase.execute(command)).rejects.toThrow(PaymentRefundFailedError);
    expect(orders.cancel).not.toHaveBeenCalled();
    expect(payment.status).toBe('SUCCEEDED');
  });

  it('rejects cancelling a shipped order', async () => {
    const { useCase, orders, provider } = setup(
      orderView({ status: 'SHIPPED', cancellable: false }),
      capturedPayment(),
    );

    await expect(useCase.execute(command)).rejects.toThrow(OrderNotCancellableError);
    expect(provider.refund).not.toHaveBeenCalled();
    expect(orders.cancel).not.toHaveBeenCalled();
  });

  it("hides another customer's order", async () => {
    const { useCase } = setup(orderView({ customerId: 'someone-else' }), null);

    await expect(useCase.execute(command)).rejects.toThrow(PaymentTargetNotFoundError);
  });
});
