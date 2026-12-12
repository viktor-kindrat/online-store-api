import { Check, Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { DiscountType } from '../../domain/discount-type.js';

@Entity({ name: 'promotions' })
@Check('CHK_promotions_value_positive', `"value" > 0`)
@Check('CHK_promotions_usage_limit_positive', `"usageLimit" > 0`)
@Check('CHK_promotions_min_order_non_negative', `"minOrderMinor" >= 0`)
export class PromotionOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 50 })
  code!: string;

  @Column({ type: 'varchar', length: 20 })
  discountType!: DiscountType;

  @Column({ type: 'integer' })
  value!: number;

  @Column({ type: 'integer' })
  minOrderMinor!: number;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ type: 'integer' })
  usageLimit!: number;
}
