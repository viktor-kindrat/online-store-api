import { randomUUID } from 'node:crypto';

export const REDEMPTION_STATUSES = ['RESERVED', 'CONFIRMED', 'RELEASED'] as const;

export type RedemptionStatus = (typeof REDEMPTION_STATUSES)[number];

export const ACTIVE_REDEMPTION_STATUSES: readonly RedemptionStatus[] = [
  'RESERVED',
  'CONFIRMED',
];

export class PromotionRedemption {
  constructor(
    public readonly id: string,
    public readonly promotionId: string,
    public readonly orderId: string,
    public readonly status: RedemptionStatus,
  ) {}

  static reserve(promotionId: string, orderId: string): PromotionRedemption {
    return new PromotionRedemption(randomUUID(), promotionId, orderId, 'RESERVED');
  }
}
