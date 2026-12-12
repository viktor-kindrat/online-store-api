import { Check, Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'order_items' })
@Check('CHK_order_items_quantity_positive', `"quantity" > 0`)
@Check('CHK_order_items_unit_price_non_negative', `"unitPriceMinor" >= 0`)
export class OrderItemOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  orderId!: string;

  @Column({ type: 'uuid' })
  productId!: string;

  @Column({ type: 'varchar', length: 200 })
  productName!: string;

  @Column({ type: 'integer' })
  unitPriceMinor!: number;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl!: string | null;
}
