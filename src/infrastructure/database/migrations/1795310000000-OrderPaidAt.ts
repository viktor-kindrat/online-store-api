import { MigrationInterface, QueryRunner } from "typeorm";

export class OrderPaidAt1795310000000 implements MigrationInterface {
    name = 'OrderPaidAt1795310000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "paidAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`UPDATE "orders" SET "paidAt" = "createdAt" WHERE "status" IN ('PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED')`);
        await queryRunner.query(`CREATE INDEX "IDX_orders_paidAt" ON "orders" ("paidAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_orders_createdAt" ON "orders" ("createdAt") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_orders_createdAt"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_orders_paidAt"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "paidAt"`);
    }

}
