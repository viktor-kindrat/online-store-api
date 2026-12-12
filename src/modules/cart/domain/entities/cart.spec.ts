import { describe, expect, it } from 'vitest';
import { CartItemNotFoundError } from '../errors/cart-item-not-found.error.js';
import { CartItemQuantityLimitExceededError } from '../errors/cart-item-quantity-limit-exceeded.error.js';
import { CartLimitExceededError } from '../errors/cart-limit-exceeded.error.js';
import { Cart } from './cart.js';

const MAX_PER_ORDER = 10;

describe('Cart', () => {
  it('merges quantity when adding the same product', () => {
    const cart = Cart.createEmpty('customer-1');
    cart.addItem('product-1', 2, MAX_PER_ORDER);
    cart.addItem('product-1', 3, MAX_PER_ORDER);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]?.quantity).toBe(5);
  });

  it('rejects exceeding the product per-order limit', () => {
    const cart = Cart.createEmpty('customer-1');
    expect(() => cart.addItem('product-1', 3, 2)).toThrow(
      CartItemQuantityLimitExceededError,
    );
  });

  it('rejects merging past the product per-order limit', () => {
    const cart = Cart.createEmpty('customer-1');
    cart.addItem('product-1', 2, 3);
    expect(() => cart.addItem('product-1', 2, 3)).toThrow(
      CartItemQuantityLimitExceededError,
    );
    expect(cart.items[0]?.quantity).toBe(2);
  });

  it('caps the per-order limit at the cart maximum', () => {
    const cart = Cart.createEmpty('customer-1');
    expect(() => cart.addItem('product-1', 101, 500)).toThrow(
      CartItemQuantityLimitExceededError,
    );
  });

  it('rejects a non-positive quantity', () => {
    const cart = Cart.createEmpty('customer-1');
    expect(() => cart.addItem('product-1', 0, MAX_PER_ORDER)).toThrow(
      CartLimitExceededError,
    );
  });

  it('rejects more distinct products than allowed', () => {
    const cart = Cart.createEmpty('customer-1');
    for (let index = 0; index < 50; index += 1) {
      cart.addItem(`product-${index}`, 1, MAX_PER_ORDER);
    }
    expect(() => cart.addItem('product-50', 1, MAX_PER_ORDER)).toThrow(
      CartLimitExceededError,
    );
  });

  it('rejects changing a quantity past the product per-order limit', () => {
    const cart = Cart.createEmpty('customer-1');
    cart.addItem('product-1', 1, 2);
    const itemId = cart.items[0]?.id ?? '';
    expect(() => cart.changeItemQuantity(itemId, 3, 2)).toThrow(
      CartItemQuantityLimitExceededError,
    );
    cart.changeItemQuantity(itemId, 2, 2);
    expect(cart.items[0]?.quantity).toBe(2);
  });

  it('removes an item', () => {
    const cart = Cart.createEmpty('customer-1');
    cart.addItem('product-1', 1, MAX_PER_ORDER);
    const itemId = cart.items[0]?.id ?? '';
    cart.removeItem(itemId);
    expect(cart.items).toHaveLength(0);
  });

  it('throws when removing a missing item', () => {
    const cart = Cart.createEmpty('customer-1');
    expect(() => cart.removeItem('missing')).toThrow(CartItemNotFoundError);
  });
});
