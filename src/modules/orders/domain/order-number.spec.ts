import { describe, expect, it } from 'vitest';
import { OrderNumber } from './order-number.js';

describe('OrderNumber', () => {
  it('pads short sequences to a fixed-width reference', () => {
    expect(OrderNumber.of(42).toString()).toBe('MH-000042');
  });

  it('keeps sequences wider than the padding intact', () => {
    expect(OrderNumber.of(1234567).toString()).toBe('MH-1234567');
  });
});
