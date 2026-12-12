import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { RedemptionStatus } from '../../domain/entities/promotion-redemption.js';

@Entity({ name: 'promotion_redemptions' })
@Index('IDX_promotion_redemptions_promotion_status', ['promotionId', 'status'])
export class PromotionRedemptionOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  promotionId!: string;

  @Index('UQ_promotion_redemptions_orderId', { unique: true })
  @Column({ type: 'uuid' })
  orderId!: string;

  @Column({ type: 'varchar', length: 20 })
  status!: RedemptionStatus;
}
