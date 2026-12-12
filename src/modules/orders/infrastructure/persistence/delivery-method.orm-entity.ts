import { Check, Column, Entity, PrimaryColumn } from 'typeorm';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';

@Entity({ name: 'delivery_methods' })
@Check('CHK_delivery_methods_fee_non_negative', '"feeMinor" >= 0')
export class DeliveryMethodOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  code!: DeliveryMethodCode;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'integer' })
  feeMinor!: number;

  @Column({ type: 'integer' })
  sortOrder!: number;
}
