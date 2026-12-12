import { describe, expect, it } from 'vitest';
import { InvalidOrderTransitionError } from '../errors/invalid-order-transition.error.js';
import { OrderNumber } from '../order-number.js';
import { Order } from './order.js';
import { OrderItem } from './order-item.js';

function makeOrder(): Order {
  return Order.create({
    number: OrderNumber.of(1),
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

describe('Order', () => {
  it('starts PENDING_PAYMENT with a computed total', () => {
    const order = makeOrder();
    expect(order.status).toBe('PENDING_PAYMENT');
    expect(order.totalMinor).toBe(10000);
  });

  it('allows PENDING_PAYMENT to PAID', () => {
    const order = makeOrder();
    order.markPaid();
    expect(order.status).toBe('PAID');
  });

  it('rejects paying an order twice', () => {
    const order = makeOrder();
    order.markPaid();
    expect(() => order.markPaid()).toThrow(InvalidOrderTransitionError);
  });

  it('cancels an unpaid order', () => {
    const order = makeOrder();
    expect(order.canBeCancelled()).toBe(true);
    order.cancel();
    expect(order.status).toBe('CANCELLED');
    expect(order.hasCapturedPayment()).toBe(false);
  });

  it('cancels a paid or processing order that still needs a refund', () => {
    const paid = makeOrder();
    paid.markPaid();
    expect(paid.hasCapturedPayment()).toBe(true);
    paid.cancel();
    expect(paid.status).toBe('CANCELLED');

    const processing = makeOrder();
    processing.markPaid();
    processing.changeStatus('PROCESSING');
    expect(processing.canBeCancelled()).toBe(true);
    processing.cancel();
    expect(processing.status).toBe('CANCELLED');
  });

  it('rejects cancelling an order once it has been shipped', () => {
    const order = makeOrder();
    order.markPaid();
    order.changeStatus('PROCESSING');
    order.changeStatus('SHIPPED');
    expect(order.canBeCancelled()).toBe(false);
    expect(() => order.cancel()).toThrow(InvalidOrderTransitionError);
  });

  it('rejects cancelling an order twice', () => {
    const order = makeOrder();
    order.cancel();
    expect(order.canBeCancelled()).toBe(false);
    expect(() => order.cancel()).toThrow(InvalidOrderTransitionError);
  });
});
