import { MigrationInterface, QueryRunner } from "typeorm";

export class OrderNumbersAndItemImages1795280000000 implements MigrationInterface {
    name = 'OrderNumbersAndItemImages1795280000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SEQUENCE "order_number_seq" START WITH 1`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "number" integer`);
        await queryRunner.query(`UPDATE "orders" SET "number" = ordered."rank" FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS "rank" FROM "orders") AS ordered WHERE "orders"."id" = ordered."id"`);
        await queryRunner.query(`SELECT setval('order_number_seq', COALESCE((SELECT MAX("number") FROM "orders"), 0) + 1, false)`);
        await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "number" SET NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_orders_number" ON "orders" ("number") `);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "imageUrl" character varying(500)`);
        await queryRunner.query(`UPDATE "order_items" SET "imageUrl" = '/api/v1/media/' || primary_image."id" FROM (SELECT DISTINCT ON ("productId") "id", "productId" FROM "product_images" ORDER BY "productId", "sortOrder") AS primary_image WHERE "order_items"."productId" = primary_image."productId"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "imageUrl"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_orders_number"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "number"`);
        await queryRunner.query(`DROP SEQUENCE "order_number_seq"`);
    }

}
