import { describe, expect, it, vi } from 'vitest';
import type { InventoryPort } from '../../../inventory/public/inventory.port.js';
import type {
  MarkPaidOutcome,
  OrdersPort,
} from '../../../orders/public/index.js';
import type {
  TransactionContext,
  TransactionManager,
} from '../../../../shared/application/transaction.js';
import { Payment } from '../../domain/entities/payment.js';
import type { OrderPaidPublisher } from '../events/order-paid.publisher.js';
import type {
  PaymentEvent,
  PaymentProvider,
  PaymentProviderFactory,
} from '../ports/payment-provider.port.js';
import type { PaymentRepository } from '../ports/payment.repository.port.js';
import { HandlePaymentWebhookUseCase } from './handle-payment-webhook.use-case.js';

const REFERENCE = 'provider-ref-1';
const TX = { brand: 'TransactionContext' } as TransactionContext;

function setup(
  payment: Payment,
  markPaidOutcome: MarkPaidOutcome = 'PAID',
  event: PaymentEvent = { providerReference: REFERENCE, outcome: 'SUCCEEDED' },
) {
  const markPaid = vi
    .fn<OrdersPort['markPaid']>()
    .mockResolvedValue(markPaidOutcome);
  const commitReservation = vi
    .fn<InventoryPort['commitReservation']>()
    .mockResolvedValue(undefined);
  const save = vi.fn<PaymentRepository['save']>().mockResolvedValue(undefined);
  const saveWithin = vi
    .fn<PaymentRepository['saveWithin']>()
    .mockResolvedValue(undefined);
  const publish = vi
    .fn<OrderPaidPublisher['publish']>()
    .mockResolvedValue(undefined);
  const refund = vi
    .fn<PaymentProvider['refund']>()
    .mockResolvedValue(undefined);

  const provider: PaymentProvider = {
    name: 'any',
    createPayment: vi.fn<PaymentProvider['createPayment']>(),
    verifyWebhook: () => event,
    refund,
  };
  const factory: PaymentProviderFactory = {
    create: () => provider,
    startPayment: vi.fn<PaymentProviderFactory['startPayment']>(),
  };
  const transactions: TransactionManager = { run: (work) => work(TX) };
  const useCase = new HandlePaymentWebhookUseCase(
    factory,
    {
      findByOrderId: vi.fn<PaymentRepository['findByOrderId']>(),
      findByOrderIdWithin: vi.fn<PaymentRepository['findByOrderIdWithin']>(),
      findByProviderReference: vi
        .fn<PaymentRepository['findByProviderReference']>()
        .mockResolvedValue(payment),
      save,
      saveWithin,
    },
    {
      getForPayment: vi.fn<OrdersPort['getForPayment']>(),
      getReceipt: vi.fn<OrdersPort['getReceipt']>(),
      markPaid,
      cancel: vi.fn<OrdersPort['cancel']>(),
    },
    { commitReservation } as unknown as InventoryPort,
    transactions,
    { publish } as unknown as OrderPaidPublisher,
  );
  return {
    useCase,
    markPaid,
    commitReservation,
    save,
    saveWithin,
    publish,
    refund,
  };
}

function wayForPayPayment(): Payment {
  const payment = Payment.create('order-1', 1000, 'wayforpay');
  payment.addAttempt(REFERENCE);
  return payment;
}

describe('HandlePaymentWebhookUseCase', () => {
  it('rejects a webhook whose path provider does not match the payment provider', async () => {
    const payment = wayForPayPayment();
    const { useCase, markPaid, commitReservation, publish } = setup(payment);

    await useCase.execute({ providerName: 'mock', payload: {} });

    expect(payment.status).toBe('PENDING');
    expect(markPaid).not.toHaveBeenCalled();
    expect(commitReservation).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('settles the order when the path provider matches the payment provider', async () => {
    const payment = wayForPayPayment();
    const { useCase, markPaid, commitReservation, saveWithin, publish } =
      setup(payment);

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(payment.status).toBe('SUCCEEDED');
    expect(markPaid).toHaveBeenCalledWith('order-1', TX);
    expect(saveWithin).toHaveBeenCalledWith(payment, TX);
    expect(commitReservation).toHaveBeenCalledWith('order-1', TX);
    expect(publish).toHaveBeenCalledWith({
      orderId: 'order-1',
      amountMinor: 1000,
    });
  });

  it('fails the payment instead of paying the order when the paid amount differs', async () => {
    const payment = wayForPayPayment();
    const { useCase, markPaid, save, publish } = setup(payment, 'PAID', {
      providerReference: REFERENCE,
      outcome: 'SUCCEEDED',
      amountMinor: 1,
    });

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(payment.status).toBe('FAILED');
    expect(save).toHaveBeenCalledWith(payment);
    expect(markPaid).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('pays the order when the reported amount matches', async () => {
    const payment = wayForPayPayment();
    const { useCase, markPaid } = setup(payment, 'PAID', {
      providerReference: REFERENCE,
      outcome: 'SUCCEEDED',
      amountMinor: 1000,
    });

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(payment.status).toBe('SUCCEEDED');
    expect(markPaid).toHaveBeenCalledWith('order-1', TX);
  });

  it('refunds a payment that arrives after the order was cancelled', async () => {
    const payment = wayForPayPayment();
    const { useCase, commitReservation, save, publish, refund } = setup(
      payment,
      'CANCELLED',
    );

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(refund).toHaveBeenCalledWith({
      providerReference: REFERENCE,
      amountMinor: 1000,
    });
    expect(payment.status).toBe('REFUNDED');
    expect(save).toHaveBeenCalledWith(payment);
    expect(commitReservation).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('does not commit stock or republish when a concurrent webhook already paid the order', async () => {
    const payment = wayForPayPayment();
    const { useCase, commitReservation, saveWithin, publish } = setup(
      payment,
      'ALREADY_PAID',
    );

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(commitReservation).not.toHaveBeenCalled();
    expect(saveWithin).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });
});
