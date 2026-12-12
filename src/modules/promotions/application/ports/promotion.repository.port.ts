import type { TransactionContext } from '../../../../shared/application/transaction.js';
import type {
  PromotionRedemption,
  RedemptionStatus,
} from '../../domain/entities/promotion-redemption.js';
import type { Promotion } from '../../domain/entities/promotion.js';

export const PROMOTION_REPOSITORY = 'PROMOTION_REPOSITORY';

export interface PromotionRepository {
  findByCode(code: string): Promise<Promotion | null>;
  findById(id: string): Promise<Promotion | null>;
  findByIdForUpdate(id: string, tx: TransactionContext): Promise<Promotion | null>;
  save(promotion: Promotion): Promise<void>;
  countActiveRedemptions(
    promotionId: string,
    tx?: TransactionContext,
  ): Promise<number>;
  addRedemption(
    redemption: PromotionRedemption,
    tx: TransactionContext,
  ): Promise<void>;
  changeRedemptionStatus(
    orderId: string,
    from: readonly RedemptionStatus[],
    to: RedemptionStatus,
    tx: TransactionContext,
  ): Promise<void>;
  listAll(): Promise<Promotion[]>;
}
