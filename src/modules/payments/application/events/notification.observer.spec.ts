import { describe, expect, it, vi } from 'vitest';
import type { UserDirectory } from '../../../identity/public/index.js';
import type { OrderPaidNotifier } from '../../../notifications/public/index.js';
import type { OrdersPort } from '../../../orders/public/index.js';
import { NotificationObserver } from './notification.observer.js';

function setup(customerEmail: string | null) {
  const getReceipt = vi.fn<OrdersPort['getReceipt']>().mockResolvedValue({
    id: 'order-1',
    number: 'MH-000042',
    customerId: 'customer-1',
    lines: [
      {
        name: 'Шарф',
        quantity: 2,
        unitPriceMinor: 125000,
        lineTotalMinor: 250000,
      },
    ],
    subtotalMinor: 250000,
    discountMinor: 0,
    deliveryFeeMinor: 0,
    totalMinor: 250000,
  });
  const findContact = vi.fn<UserDirectory['findContact']>().mockResolvedValue(
    customerEmail
      ? {
          id: 'customer-1',
          email: customerEmail,
          emailVerified: true,
          registeredAt: new Date(),
        }
      : null,
  );
  const sendOrderPaid = vi
    .fn<OrderPaidNotifier['sendOrderPaid']>()
    .mockResolvedValue();
  const observer = new NotificationObserver(
    { getReceipt } as unknown as OrdersPort,
    { findContact } as unknown as UserDirectory,
    { sendOrderPaid },
  );
  return { observer, sendOrderPaid };
}

describe('NotificationObserver', () => {
  it('emails the customer that the order was paid', async () => {
    const { observer, sendOrderPaid } = setup('buyer@example.com');

    await observer.handle({ orderId: 'order-1', amountMinor: 250000 });

    expect(sendOrderPaid).toHaveBeenCalledWith({
      email: 'buyer@example.com',
      orderNumber: 'MH-000042',
      lines: [
        {
          name: 'Шарф',
          quantity: 2,
          unitPriceMinor: 125000,
          lineTotalMinor: 250000,
        },
      ],
      subtotalMinor: 250000,
      discountMinor: 0,
      deliveryFeeMinor: 0,
      totalMinor: 250000,
    });
  });

  it('skips the email when the customer account no longer exists', async () => {
    const { observer, sendOrderPaid } = setup(null);

    await observer.handle({ orderId: 'order-1', amountMinor: 250000 });

    expect(sendOrderPaid).not.toHaveBeenCalled();
  });
});
