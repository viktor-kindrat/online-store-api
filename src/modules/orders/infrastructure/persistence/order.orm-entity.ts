import { Check, Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';
import type { OrderStatus } from '../../domain/order-status.js';
import type { ShippingAddress } from '../../domain/shipping-address.js';

@Entity({ name: 'orders' })
@Check('CHK_orders_amounts_non_negative', `"subtotalMinor" >= 0 AND "discountMinor" >= 0 AND "deliveryFeeMinor" >= 0 AND "totalMinor" >= 0`)
export class OrderOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Index('IDX_orders_number', { unique: true })
  @Column({ type: 'integer' })
  number!: number;

  @Index()
  @Column({ type: 'uuid' })
  customerId!: string;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  status!: OrderStatus;

  @Column({ type: 'integer' })
  subtotalMinor!: number;

  @Column({ type: 'integer' })
  discountMinor!: number;

  @Column({ type: 'varchar', length: 30 })
  deliveryMethod!: DeliveryMethodCode;

  @Column({ type: 'integer' })
  deliveryFeeMinor!: number;

  @Column({ type: 'integer' })
  totalMinor!: number;

  @Column({ type: 'jsonb' })
  shippingAddress!: ShippingAddress;

  @Column({ type: 'uuid', nullable: true })
  promotionId!: string | null;

  @Index('IDX_orders_createdAt')
  @Column({ type: 'timestamptz' })
  createdAt!: Date;

  @Index('IDX_orders_paidAt')
  @Column({ type: 'timestamptz', nullable: true })
  paidAt!: Date | null;
}
