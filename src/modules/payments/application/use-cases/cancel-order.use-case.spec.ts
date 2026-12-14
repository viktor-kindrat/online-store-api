import { describe, expect, it, vi } from 'vitest';
import type {
  TransactionContext,
  TransactionManager,
} from '../../../../shared/application/transaction.js';
import type { UserDirectory } from '../../../identity/public/index.js';
import type { OrderStatusNotifier } from '../../../notifications/public/index.js';
import type {
  OrderPaymentView,
  OrdersPort,
} from '../../../orders/public/index.js';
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
    getForPayment: vi
      .fn<OrdersPort['getForPayment']>()
      .mockResolvedValue(order),
    getReceipt: vi.fn<OrdersPort['getReceipt']>().mockResolvedValue({
      id: 'order-1',
      number: 'MH-000001',
      customerId: 'customer-1',
      lines: [
        {
          name: 'Шарф',
          quantity: 1,
          unitPriceMinor: 15000,
          lineTotalMinor: 15000,
        },
      ],
      subtotalMinor: 15000,
      discountMinor: 0,
      deliveryFeeMinor: 0,
      totalMinor: 15000,
    }),
    markPaid: vi.fn<OrdersPort['markPaid']>(),
    cancel: vi.fn<OrdersPort['cancel']>().mockResolvedValue(undefined),
  };
  const payments = {
    findByOrderId: vi.fn<PaymentRepository['findByOrderId']>(),
    findByOrderIdWithin: vi
      .fn<PaymentRepository['findByOrderIdWithin']>()
      .mockResolvedValue(payment),
    findByProviderReference:
      vi.fn<PaymentRepository['findByProviderReference']>(),
    save: vi.fn<PaymentRepository['save']>(),
    saveWithin: vi
      .fn<PaymentRepository['saveWithin']>()
      .mockResolvedValue(undefined),
  };
  const provider = {
    name: 'mock',
    createPayment: vi.fn<PaymentProvider['createPayment']>(),
    verifyWebhook: vi.fn<PaymentProvider['verifyWebhook']>(),
    refund: vi.fn<PaymentProvider['refund']>().mockResolvedValue(undefined),
  };
  const factory: PaymentProviderFactory = {
    create: () => provider,
    startPayment: vi.fn<PaymentProviderFactory['startPayment']>(),
  };
  const commits = { count: 0 };
  const transactions: TransactionManager = {
    run: async (work) => {
      const result = await work(TX);
      commits.count += 1;
      return result;
    },
  };
  const users = {
    findContact: vi.fn<UserDirectory['findContact']>().mockResolvedValue({
      id: 'customer-1',
      email: 'buyer@example.com',
      emailVerified: true,
      registeredAt: new Date(),
    }),
    searchCustomers: vi.fn<UserDirectory['searchCustomers']>(),
  };
  const notifier = {
    sendOrderStatus: vi
      .fn<OrderStatusNotifier['sendOrderStatus']>()
      .mockResolvedValue(),
  };
  const useCase = new CancelOrderUseCase(
    orders,
    payments,
    factory,
    transactions,
    users,
    notifier,
  );
  return { useCase, orders, payments, provider, commits, notifier };
}

function orderView(
  overrides: Partial<OrderPaymentView> = {},
): OrderPaymentView {
  return {
    id: 'order-1',
    number: 'MH-000001',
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

    expect(result).toEqual({
      orderId: 'order-1',
      status: 'CANCELLED',
      refundedMinor: 0,
    });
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
    expect(payments.findByOrderIdWithin).toHaveBeenCalledWith('order-1', TX);
    expect(result.refundedMinor).toBe(15000);
  });

  it('rolls the cancellation back when the refund is declined', async () => {
    const payment = capturedPayment();
    const { useCase, payments, provider, commits } = setup(
      orderView({ status: 'PAID' }),
      payment,
    );
    provider.refund.mockRejectedValue(new PaymentRefundFailedError());

    await expect(useCase.execute(command)).rejects.toThrow(
      PaymentRefundFailedError,
    );
    expect(commits.count).toBe(0);
    expect(payments.saveWithin).not.toHaveBeenCalled();
    expect(payment.status).toBe('SUCCEEDED');
  });

  it('rejects cancelling a shipped order', async () => {
    const { useCase, orders, provider } = setup(
      orderView({ status: 'SHIPPED', cancellable: false }),
      capturedPayment(),
    );

    await expect(useCase.execute(command)).rejects.toThrow(
      OrderNotCancellableError,
    );
    expect(provider.refund).not.toHaveBeenCalled();
    expect(orders.cancel).not.toHaveBeenCalled();
  });

  it('emails the customer about the cancellation and the refund', async () => {
    const { useCase, notifier } = setup(
      orderView({ status: 'PAID' }),
      capturedPayment(),
    );

    await useCase.execute(command);

    expect(notifier.sendOrderStatus).toHaveBeenCalledWith({
      email: 'buyer@example.com',
      orderNumber: 'MH-000001',
      status: 'CANCELLED',
      lines: [
        {
          name: 'Шарф',
          quantity: 1,
          unitPriceMinor: 15000,
          lineTotalMinor: 15000,
        },
      ],
      totalMinor: 15000,
      refundedMinor: 15000,
    });
  });

  it('keeps the cancellation when the email cannot be sent', async () => {
    const { useCase, notifier } = setup(orderView(), null);
    notifier.sendOrderStatus.mockRejectedValue(new Error('down'));

    await expect(useCase.execute(command)).resolves.toMatchObject({
      status: 'CANCELLED',
    });
  });

  it('does not email when the cancellation is rejected', async () => {
    const { useCase, notifier } = setup(
      orderView({ status: 'SHIPPED', cancellable: false }),
      capturedPayment(),
    );

    await expect(useCase.execute(command)).rejects.toThrow(
      OrderNotCancellableError,
    );
    expect(notifier.sendOrderStatus).not.toHaveBeenCalled();
  });

  it("hides another customer's order", async () => {
    const { useCase } = setup(orderView({ customerId: 'someone-else' }), null);

    await expect(useCase.execute(command)).rejects.toThrow(
      PaymentTargetNotFoundError,
    );
  });

  describe('as an admin', () => {
    it("refunds and cancels any customer's paid order", async () => {
      const payment = capturedPayment();
      const { useCase, orders, provider, notifier } = setup(
        orderView({ status: 'PAID', customerId: 'someone-else' }),
        payment,
      );

      const result = await useCase.executeAsAdmin('order-1');

      expect(provider.refund).toHaveBeenCalledWith({
        providerReference: 'ref-ok',
        amountMinor: 15000,
      });
      expect(payment.status).toBe('REFUNDED');
      expect(orders.cancel).toHaveBeenCalledWith('order-1', TX);
      expect(notifier.sendOrderStatus).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'CANCELLED', refundedMinor: 15000 }),
      );
      expect(result).toEqual({
        orderId: 'order-1',
        status: 'CANCELLED',
        refundedMinor: 15000,
      });
    });

    it('rejects cancelling a shipped order', async () => {
      const { useCase, orders, provider } = setup(
        orderView({ status: 'SHIPPED', cancellable: false }),
        capturedPayment(),
      );

      await expect(useCase.executeAsAdmin('order-1')).rejects.toThrow(
        OrderNotCancellableError,
      );
      expect(provider.refund).not.toHaveBeenCalled();
      expect(orders.cancel).not.toHaveBeenCalled();
    });

    it('reports a missing order', async () => {
      const { useCase } = setup(null, null);

      await expect(useCase.executeAsAdmin('order-1')).rejects.toThrow(
        PaymentTargetNotFoundError,
      );
    });
  });
});
