import { describe, expect, it, vi } from 'vitest';
import type { UserDirectory } from '../../../identity/public/index.js';
import type { OrderStatusNotifier } from '../../../notifications/public/index.js';
import { Order } from '../../domain/entities/order.js';
import { OrderItem } from '../../domain/entities/order-item.js';
import { OrderNumber } from '../../domain/order-number.js';
import { OrderStatusNotificationService } from './order-status-notification.service.js';

function makeOrder(): Order {
  return Order.create({
    number: OrderNumber.of(42),
    customerId: 'customer-1',
    items: [new OrderItem('item-1', 'product-1', 'Product', 10000, 1, null)],
    subtotalMinor: 10000,
    discountMinor: 0,
    deliveryMethod: 'PICKUP',
    deliveryFeeMinor: 0,
    shippingAddress: { city: 'Lviv', street: 'Main', postalCode: '79000' },
    promotionId: null,
  });
}

function setup(
  sendOrderStatus = vi
    .fn<OrderStatusNotifier['sendOrderStatus']>()
    .mockResolvedValue(),
) {
  const findContact = vi.fn<UserDirectory['findContact']>().mockResolvedValue({
    id: 'customer-1',
    email: 'buyer@example.com',
    emailVerified: true,
    registeredAt: new Date(),
  });
  const service = new OrderStatusNotificationService(
    { findContact } as unknown as UserDirectory,
    { sendOrderStatus },
  );
  return { service, sendOrderStatus };
}

describe('OrderStatusNotificationService', () => {
  it('emails the customer about a cancelled order', async () => {
    const { service, sendOrderStatus } = setup();
    const order = makeOrder();
    order.cancel();

    await service.notifyCustomer(order);

    expect(sendOrderStatus).toHaveBeenCalledWith({
      email: 'buyer@example.com',
      orderNumber: order.number.toString(),
      status: 'CANCELLED',
      lines: [
        {
          name: 'Product',
          quantity: 1,
          unitPriceMinor: 10000,
          lineTotalMinor: 10000,
        },
      ],
      totalMinor: 10000,
    });
  });

  it('stays silent for statuses that have their own email or none', async () => {
    const { service, sendOrderStatus } = setup();

    await service.notifyCustomer(makeOrder());

    expect(sendOrderStatus).not.toHaveBeenCalled();
  });

  it('does not fail the status change when the email cannot be sent', async () => {
    const { service } = setup(
      vi
        .fn<OrderStatusNotifier['sendOrderStatus']>()
        .mockRejectedValue(new Error('down')),
    );
    const order = makeOrder();
    order.cancel();

    await expect(service.notifyCustomer(order)).resolves.toBeUndefined();
  });
});
