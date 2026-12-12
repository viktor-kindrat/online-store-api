import { MigrationInterface, QueryRunner } from "typeorm";

export class ProductMaxPerOrder1795300000000 implements MigrationInterface {
    name = 'ProductMaxPerOrder1795300000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "products" ADD "maxPerOrder" integer NOT NULL DEFAULT '10'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "maxPerOrder"`);
    }

}
