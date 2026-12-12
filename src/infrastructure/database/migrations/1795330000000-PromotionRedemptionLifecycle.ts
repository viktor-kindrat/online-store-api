import { MigrationInterface, QueryRunner } from "typeorm";

export class PromotionRedemptionLifecycle1795330000000 implements MigrationInterface {
    name = 'PromotionRedemptionLifecycle1795330000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "promotion_redemptions" ADD "status" character varying(20) NOT NULL DEFAULT 'CONFIRMED'`);
        await queryRunner.query(`UPDATE "promotion_redemptions" r SET "status" = CASE o."status" WHEN 'CANCELLED' THEN 'RELEASED' WHEN 'PENDING_PAYMENT' THEN 'RESERVED' ELSE 'CONFIRMED' END FROM "orders" o WHERE o."id" = r."orderId"`);
        await queryRunner.query(`ALTER TABLE "promotion_redemptions" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_promotion_redemptions_orderId" ON "promotion_redemptions" ("orderId") `);
        await queryRunner.query(`CREATE INDEX "IDX_promotion_redemptions_promotion_status" ON "promotion_redemptions" ("promotionId", "status") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_promotion_redemptions_promotion_status"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_promotion_redemptions_orderId"`);
        await queryRunner.query(`ALTER TABLE "promotion_redemptions" DROP COLUMN "status"`);
    }

}
