import { describe, expect, it } from 'vitest';
import { InvalidOrderTransitionError } from '../errors/invalid-order-transition.error.js';
import { OrderTotalLimitExceededError } from '../errors/order-total-limit-exceeded.error.js';
import { OrderTotalNotPayableError } from '../errors/order-total-not-payable.error.js';
import { ORDER_LIMITS } from '../order-limits.js';
import { OrderNumber } from '../order-number.js';
import { Order } from './order.js';
import { OrderItem } from './order-item.js';

function makeOrder(subtotalMinor = 10000): Order {
  return Order.create({
    number: OrderNumber.of(1),
    customerId: 'customer-1',
    items: [new OrderItem('item-1', 'product-1', 'Product', subtotalMinor, 1, null)],
    subtotalMinor,
    discountMinor: 0,
    deliveryMethod: 'PICKUP',
    deliveryFeeMinor: 0,
    shippingAddress: { city: 'Lviv', street: 'Main', postalCode: '79000' },
    promotionId: null,
  });
}

const PAID_AT = new Date('2026-12-01T12:00:00.000Z');

describe('Order', () => {
  it('starts PENDING_PAYMENT with a computed total', () => {
    const order = makeOrder();
    expect(order.status).toBe('PENDING_PAYMENT');
    expect(order.totalMinor).toBe(10000);
  });

  it('accepts a subtotal exactly at the maximum', () => {
    const order = makeOrder(ORDER_LIMITS.MAX_SUBTOTAL_MINOR);
    expect(order.subtotalMinor).toBe(ORDER_LIMITS.MAX_SUBTOTAL_MINOR);
  });

  it('rejects a subtotal above the maximum', () => {
    expect(() => makeOrder(ORDER_LIMITS.MAX_SUBTOTAL_MINOR + 1)).toThrow(
      OrderTotalLimitExceededError,
    );
  });

  it('rejects an order with nothing to pay', () => {
    expect(() =>
      Order.create({
        number: OrderNumber.of(1),
        customerId: 'customer-1',
        items: [new OrderItem('item-1', 'product-1', 'Product', 10000, 1, null)],
        subtotalMinor: 10000,
        discountMinor: 10000,
        deliveryMethod: 'PICKUP',
        deliveryFeeMinor: 0,
        shippingAddress: { city: 'Lviv', street: 'Main', postalCode: '79000' },
        promotionId: null,
      }),
    ).toThrow(OrderTotalNotPayableError);
  });

  it('accepts a fully discounted order that still pays for delivery', () => {
    const order = Order.create({
      number: OrderNumber.of(1),
      customerId: 'customer-1',
      items: [new OrderItem('item-1', 'product-1', 'Product', 10000, 1, null)],
      subtotalMinor: 10000,
      discountMinor: 10000,
      deliveryMethod: 'COURIER',
      deliveryFeeMinor: 5000,
      shippingAddress: { city: 'Lviv', street: 'Main', postalCode: '79000' },
      promotionId: null,
    });
    expect(order.totalMinor).toBe(5000);
  });

  it('allows PENDING_PAYMENT to PAID and records when it was paid', () => {
    const order = makeOrder();
    order.markPaid(PAID_AT);
    expect(order.status).toBe('PAID');
    expect(order.paidAt).toBe(PAID_AT);
  });

  it('rejects paying an order twice', () => {
    const order = makeOrder();
    order.markPaid(PAID_AT);
    expect(() => order.markPaid(PAID_AT)).toThrow(InvalidOrderTransitionError);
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
    paid.markPaid(PAID_AT);
    expect(paid.hasCapturedPayment()).toBe(true);
    paid.cancel();
    expect(paid.status).toBe('CANCELLED');

    const processing = makeOrder();
    processing.markPaid(PAID_AT);
    processing.changeStatus('PROCESSING');
    expect(processing.canBeCancelled()).toBe(true);
    processing.cancel();
    expect(processing.status).toBe('CANCELLED');
  });

  it('rejects cancelling an order once it has been shipped', () => {
    const order = makeOrder();
    order.markPaid(PAID_AT);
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
