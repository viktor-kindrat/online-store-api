import { MigrationInterface, QueryRunner } from "typeorm";

const CHECKS: ReadonlyArray<[table: string, name: string, expression: string]> = [
    ['stock_balances', 'CHK_stock_balances_on_hand_non_negative', `"onHand" >= 0`],
    ['stock_balances', 'CHK_stock_balances_reserved_non_negative', `"reserved" >= 0`],
    ['stock_balances', 'CHK_stock_balances_reserved_within_on_hand', `"reserved" <= "onHand"`],
    ['stock_reservations', 'CHK_stock_reservations_quantity_positive', `"quantity" > 0`],
    ['products', 'CHK_products_price_non_negative', `"priceMinor" >= 0`],
    ['products', 'CHK_products_max_per_order_positive', `"maxPerOrder" IS NULL OR "maxPerOrder" > 0`],
    ['cart_items', 'CHK_cart_items_quantity_positive', `"quantity" > 0`],
    ['order_items', 'CHK_order_items_quantity_positive', `"quantity" > 0`],
    ['order_items', 'CHK_order_items_unit_price_non_negative', `"unitPriceMinor" >= 0`],
    ['orders', 'CHK_orders_amounts_non_negative', `"subtotalMinor" >= 0 AND "discountMinor" >= 0 AND "deliveryFeeMinor" >= 0 AND "totalMinor" >= 0`],
    ['payments', 'CHK_payments_amount_non_negative', `"amountMinor" >= 0`],
    ['promotions', 'CHK_promotions_value_positive', `"value" > 0`],
    ['promotions', 'CHK_promotions_usage_limit_positive', `"usageLimit" > 0`],
    ['promotions', 'CHK_promotions_min_order_non_negative', `"minOrderMinor" >= 0`],
];

export class IntegrityConstraints1795350000000 implements MigrationInterface {
    name = 'IntegrityConstraints1795350000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        for (const [table, name, expression] of CHECKS) {
            await queryRunner.query(`ALTER TABLE "${table}" ADD CONSTRAINT "${name}" CHECK (${expression}) NOT VALID`);
            await queryRunner.query(`DO $$ BEGIN ALTER TABLE "${table}" VALIDATE CONSTRAINT "${name}"; EXCEPTION WHEN check_violation THEN RAISE WARNING 'existing rows of ${table} violate ${name}; the constraint guards new writes only'; END $$`);
        }
        await queryRunner.query(`CREATE INDEX "IDX_stock_reservations_status_expiresAt" ON "stock_reservations" ("status", "expiresAt") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_stock_reservations_status_expiresAt"`);
        for (const [table, name] of [...CHECKS].reverse()) {
            await queryRunner.query(`ALTER TABLE "${table}" DROP CONSTRAINT "${name}"`);
        }
    }

}
