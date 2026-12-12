import { Inject, Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../../shared/application/transaction.js';
import {
  ACTIVE_REDEMPTION_STATUSES,
  PromotionRedemption,
} from '../../domain/entities/promotion-redemption.js';
import { DiscountCalculator } from '../../domain/strategies/discount-calculator.js';
import { PromotionExpiredError } from '../../domain/errors/promotion-expired.error.js';
import { PromotionMinimumNotMetError } from '../../domain/errors/promotion-minimum-not-met.error.js';
import { PromotionNotFoundError } from '../../domain/errors/promotion-not-found.error.js';
import { PromotionUsageExhaustedError } from '../../domain/errors/promotion-usage-exhausted.error.js';
import {
  PROMOTION_REPOSITORY,
  type PromotionRepository,
} from '../ports/promotion.repository.port.js';
import type {
  PromotionEvaluation,
  PromotionsPort,
} from '../../public/promotions.port.js';

@Injectable()
export class PromotionsFacade implements PromotionsPort {
  constructor(
    @Inject(PROMOTION_REPOSITORY)
    private readonly promotions: PromotionRepository,
    private readonly calculator: DiscountCalculator,
  ) {}

  async evaluate(
    code: string,
    subtotalMinor: number,
  ): Promise<PromotionEvaluation> {
    const promotion = await this.promotions.findByCode(code.toUpperCase());
    if (!promotion) {
      throw new PromotionNotFoundError();
    }
    if (promotion.isExpired(new Date())) {
      throw new PromotionExpiredError();
    }
    if (subtotalMinor < promotion.minOrderMinor) {
      throw new PromotionMinimumNotMetError();
    }
    const redemptions = await this.promotions.countActiveRedemptions(
      promotion.id,
    );
    if (redemptions >= promotion.usageLimit) {
      throw new PromotionUsageExhaustedError();
    }
    const discountMinor = this.calculator.calculate(
      promotion.discountType,
      promotion.value,
      subtotalMinor,
    );
    return { promotionId: promotion.id, discountMinor };
  }

  async reserveRedemption(
    promotionId: string,
    orderId: string,
    tx: TransactionContext,
  ): Promise<void> {
    const promotion = await this.promotions.findByIdForUpdate(promotionId, tx);
    if (!promotion) {
      throw new PromotionNotFoundError();
    }
    const redemptions = await this.promotions.countActiveRedemptions(
      promotionId,
      tx,
    );
    if (redemptions >= promotion.usageLimit) {
      throw new PromotionUsageExhaustedError();
    }
    await this.promotions.addRedemption(
      PromotionRedemption.reserve(promotionId, orderId),
      tx,
    );
  }

  confirmRedemption(orderId: string, tx: TransactionContext): Promise<void> {
    return this.promotions.changeRedemptionStatus(
      orderId,
      ['RESERVED'],
      'CONFIRMED',
      tx,
    );
  }

  releaseRedemption(orderId: string, tx: TransactionContext): Promise<void> {
    return this.promotions.changeRedemptionStatus(
      orderId,
      ACTIVE_REDEMPTION_STATUSES,
      'RELEASED',
      tx,
    );
  }
}
