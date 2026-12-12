import { describe, expect, it } from 'vitest';
import { InvalidPromotionMinimumError } from '../errors/invalid-promotion-minimum.error.js';
import { InvalidPromotionValueError } from '../errors/invalid-promotion-value.error.js';
import { PROMOTION_LIMITS } from '../promotion.constants.js';
import { Promotion, type CreatePromotionInput } from './promotion.js';

const baseInput: CreatePromotionInput = {
  code: 'save10',
  discountType: 'PERCENTAGE',
  value: 10,
  minOrderMinor: 0,
  expiresAt: new Date('2030-01-01T00:00:00Z'),
  usageLimit: 100,
};

describe('Promotion', () => {
  it('creates a promotion with an upper-case code', () => {
    const promotion = Promotion.create(baseInput);
    expect(promotion.code).toBe('SAVE10');
  });

  it.each([1, 100])('accepts a %s%% discount', (value) => {
    expect(Promotion.create({ ...baseInput, value }).value).toBe(value);
  });

  it.each([0, 101, 150, 10.5])('rejects a %s%% discount', (value) => {
    expect(() => Promotion.create({ ...baseInput, value })).toThrow(
      InvalidPromotionValueError,
    );
  });

  it('accepts a fixed discount up to the order subtotal cap', () => {
    const promotion = Promotion.create({
      ...baseInput,
      discountType: 'FIXED_AMOUNT',
      value: PROMOTION_LIMITS.MAX_FIXED_AMOUNT_MINOR,
    });
    expect(promotion.value).toBe(PROMOTION_LIMITS.MAX_FIXED_AMOUNT_MINOR);
  });

  it('rejects a fixed discount above the order subtotal cap', () => {
    expect(() =>
      Promotion.create({
        ...baseInput,
        discountType: 'FIXED_AMOUNT',
        value: PROMOTION_LIMITS.MAX_FIXED_AMOUNT_MINOR + 1,
      }),
    ).toThrow(InvalidPromotionValueError);
  });

  it('rejects a minimum order above the order subtotal cap', () => {
    expect(() =>
      Promotion.create({
        ...baseInput,
        minOrderMinor: PROMOTION_LIMITS.MAX_MIN_ORDER_MINOR + 1,
      }),
    ).toThrow(InvalidPromotionMinimumError);
  });

  it('validates an updated value against the existing discount type', () => {
    const promotion = Promotion.create(baseInput);
    expect(() => promotion.update({ value: 5000 })).toThrow(
      InvalidPromotionValueError,
    );
    expect(promotion.value).toBe(10);
    promotion.update({ value: 25, minOrderMinor: 10000 });
    expect(promotion.value).toBe(25);
    expect(promotion.minOrderMinor).toBe(10000);
  });
});
