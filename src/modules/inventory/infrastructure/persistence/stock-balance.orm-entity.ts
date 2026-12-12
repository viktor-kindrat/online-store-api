import { Check, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'stock_balances' })
@Check('CHK_stock_balances_on_hand_non_negative', `"onHand" >= 0`)
@Check('CHK_stock_balances_reserved_non_negative', `"reserved" >= 0`)
@Check('CHK_stock_balances_reserved_within_on_hand', `"reserved" <= "onHand"`)
export class StockBalanceOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  productId!: string;

  @Column({ type: 'integer', default: 0 })
  onHand!: number;

  @Column({ type: 'integer', default: 0 })
  reserved!: number;
}
