import { InvalidDeliveryFeeError } from './errors/invalid-delivery-fee.error.js';

export const DELIVERY_METHOD_CODES = ['COURIER', 'POSTAL_SERVICE', 'PICKUP'] as const;

export type DeliveryMethodCode = (typeof DELIVERY_METHOD_CODES)[number];

export const DELIVERY_FEE_LIMITS = {
  MIN_MINOR: 0,
  MAX_MINOR: 1_000_000,
} as const;

export class DeliveryMethod {
  constructor(
    public readonly code: DeliveryMethodCode,
    public readonly name: string,
    public readonly feeMinor: number,
    public readonly sortOrder: number,
  ) {}

  revise(changes: { name?: string; feeMinor?: number }): DeliveryMethod {
    const feeMinor = changes.feeMinor ?? this.feeMinor;
    if (
      !Number.isInteger(feeMinor) ||
      feeMinor < DELIVERY_FEE_LIMITS.MIN_MINOR ||
      feeMinor > DELIVERY_FEE_LIMITS.MAX_MINOR
    ) {
      throw new InvalidDeliveryFeeError();
    }
    return new DeliveryMethod(
      this.code,
      changes.name ?? this.name,
      feeMinor,
      this.sortOrder,
    );
  }
}
