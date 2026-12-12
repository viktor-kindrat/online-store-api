import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
} from 'typeorm';
import type { ProductStatus } from '../../domain/product-status.js';

@Entity({ name: 'products' })
@Check('CHK_products_price_non_negative', `"priceMinor" >= 0`)
@Check('CHK_products_max_per_order_positive', `"maxPerOrder" IS NULL OR "maxPerOrder" > 0`)
export class ProductOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  categoryId!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'integer' })
  priceMinor!: number;

  @Column({ type: 'integer', default: 10 })
  maxPerOrder!: number;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  status!: ProductStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
