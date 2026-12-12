import { describe, expect, it, vi } from 'vitest';
import type { InventoryPort } from '../../../inventory/public/inventory.port.js';
import type { OrdersPort } from '../../../orders/public/index.js';
import type {
  TransactionContext,
  TransactionManager,
} from '../../../../shared/application/transaction.js';
import { Payment } from '../../domain/entities/payment.js';
import { OrderPaidPublisher } from '../events/order-paid.publisher.js';
import type {
  PaymentEvent,
  PaymentProvider,
  PaymentProviderFactory,
} from '../ports/payment-provider.port.js';
import type { PaymentRepository } from '../ports/payment.repository.port.js';
import { HandlePaymentWebhookUseCase } from './handle-payment-webhook.use-case.js';

const REFERENCE = 'provider-ref-1';

function providerReturning(event: PaymentEvent): PaymentProvider {
  return {
    name: 'any',
    createPayment: vi.fn(),
    verifyWebhook: () => event,
    refund: vi.fn(),
  };
}

function setup(payment: Payment) {
  const orders = {
    getForPayment: vi.fn(async () => ({
      orderId: payment.orderId,
      customerId: 'customer-1',
      amountMinor: payment.amountMinor,
      status: 'PENDING_PAYMENT' as const,
    })),
    markPaid: vi.fn(async () => undefined),
  } as unknown as OrdersPort;
  const inventory = {
    commitReservation: vi.fn(async () => undefined),
  } as unknown as InventoryPort;
  const payments = {
    findByProviderReference: vi.fn(async () => payment),
    save: vi.fn(async () => undefined),
    saveWithin: vi.fn(async () => undefined),
  } as unknown as PaymentRepository;
  const transactions = {
    run: vi.fn(async (work: (tx: TransactionContext) => Promise<unknown>) =>
      work({ brand: 'TransactionContext' } as TransactionContext),
    ),
  } as unknown as TransactionManager;
  const publisher = { publish: vi.fn(async () => undefined) } as unknown as OrderPaidPublisher;
  const factory = {
    create: () => providerReturning({ providerReference: REFERENCE, outcome: 'SUCCEEDED' }),
  } as unknown as PaymentProviderFactory;
  const useCase = new HandlePaymentWebhookUseCase(
    factory,
    payments,
    orders,
    inventory,
    transactions,
    publisher,
  );
  return { useCase, orders, inventory, payments, transactions, publisher };
}

describe('HandlePaymentWebhookUseCase', () => {
  it('rejects a webhook whose path provider does not match the payment provider', async () => {
    const payment = Payment.create('order-1', 1000, 'wayforpay');
    payment.addAttempt(REFERENCE);
    const { useCase, orders, inventory, publisher } = setup(payment);

    await useCase.execute({ providerName: 'mock', payload: {} });

    expect(payment.status).toBe('PENDING');
    expect(orders.markPaid).not.toHaveBeenCalled();
    expect(inventory.commitReservation).not.toHaveBeenCalled();
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('settles the order when the path provider matches the payment provider', async () => {
    const payment = Payment.create('order-1', 1000, 'wayforpay');
    payment.addAttempt(REFERENCE);
    const { useCase, orders, inventory, publisher } = setup(payment);

    await useCase.execute({ providerName: 'wayforpay', payload: {} });

    expect(payment.status).toBe('SUCCEEDED');
    expect(orders.markPaid).toHaveBeenCalledWith('order-1', expect.anything());
    expect(inventory.commitReservation).toHaveBeenCalledWith('order-1', expect.anything());
    expect(publisher.publish).toHaveBeenCalledWith({ orderId: 'order-1', amountMinor: 1000 });
  });
});
