import { OrderItemQuantityLimitExceededError } from './errors/order-item-quantity-limit-exceeded.error.js';
import { OrderTotalLimitExceededError } from './errors/order-total-limit-exceeded.error.js';

export const ORDER_LIMITS = {
  MAX_SUBTOTAL_MINOR: 500_000_000,
} as const;

export function assertSubtotalWithinLimit(subtotalMinor: number): void {
  if (subtotalMinor > ORDER_LIMITS.MAX_SUBTOTAL_MINOR) {
    throw new OrderTotalLimitExceededError(ORDER_LIMITS.MAX_SUBTOTAL_MINOR);
  }
}

export function assertItemQuantityWithinLimit(
  productId: string,
  quantity: number,
  maxPerOrder: number,
): void {
  if (quantity > maxPerOrder) {
    throw new OrderItemQuantityLimitExceededError(productId, maxPerOrder);
  }
}
