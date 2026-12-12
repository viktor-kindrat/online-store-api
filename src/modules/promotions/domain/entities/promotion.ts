import { randomUUID } from 'node:crypto';
import type { DiscountType } from '../discount-type.js';
import { InvalidPromotionMinimumError } from '../errors/invalid-promotion-minimum.error.js';
import { InvalidPromotionValueError } from '../errors/invalid-promotion-value.error.js';
import { PROMOTION_LIMITS } from '../promotion.constants.js';

export interface CreatePromotionInput {
  code: string;
  discountType: DiscountType;
  value: number;
  minOrderMinor: number;
  expiresAt: Date;
  usageLimit: number;
}

export interface UpdatePromotionInput {
  value?: number | undefined;
  minOrderMinor?: number | undefined;
  expiresAt?: Date | undefined;
  usageLimit?: number | undefined;
}

const MAX_VALUE_BY_TYPE: Record<DiscountType, number> = {
  PERCENTAGE: PROMOTION_LIMITS.MAX_PERCENTAGE,
  FIXED_AMOUNT: PROMOTION_LIMITS.MAX_FIXED_AMOUNT_MINOR,
};

export class Promotion {
  constructor(
    public readonly id: string,
    public code: string,
    public discountType: DiscountType,
    public value: number,
    public minOrderMinor: number,
    public expiresAt: Date,
    public usageLimit: number,
  ) {}

  static create(input: CreatePromotionInput): Promotion {
    Promotion.assertValue(input.discountType, input.value);
    Promotion.assertMinOrder(input.minOrderMinor);
    return new Promotion(
      randomUUID(),
      input.code.toUpperCase(),
      input.discountType,
      input.value,
      input.minOrderMinor,
      input.expiresAt,
      input.usageLimit,
    );
  }

  update(input: UpdatePromotionInput): void {
    if (input.value !== undefined) {
      Promotion.assertValue(this.discountType, input.value);
      this.value = input.value;
    }
    if (input.minOrderMinor !== undefined) {
      Promotion.assertMinOrder(input.minOrderMinor);
      this.minOrderMinor = input.minOrderMinor;
    }
    if (input.expiresAt !== undefined) {
      this.expiresAt = input.expiresAt;
    }
    if (input.usageLimit !== undefined) {
      this.usageLimit = input.usageLimit;
    }
  }

  isExpired(now: Date): boolean {
    return this.expiresAt.getTime() <= now.getTime();
  }

  private static assertValue(discountType: DiscountType, value: number): void {
    const maxValue = MAX_VALUE_BY_TYPE[discountType];
    if (!Number.isInteger(value) || value < 1 || value > maxValue) {
      throw new InvalidPromotionValueError(maxValue);
    }
  }

  private static assertMinOrder(minOrderMinor: number): void {
    if (
      !Number.isInteger(minOrderMinor) ||
      minOrderMinor < 0 ||
      minOrderMinor > PROMOTION_LIMITS.MAX_MIN_ORDER_MINOR
    ) {
      throw new InvalidPromotionMinimumError(PROMOTION_LIMITS.MAX_MIN_ORDER_MINOR);
    }
  }
}
