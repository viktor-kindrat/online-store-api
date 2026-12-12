import { MigrationInterface, QueryRunner } from "typeorm";

export class IdempotencyClaims1795340000000 implements MigrationInterface {
    name = 'IdempotencyClaims1795340000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "idempotency_keys" ALTER COLUMN "responseStatus" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "idempotency_keys" ALTER COLUMN "responseBody" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "idempotency_keys" WHERE "responseStatus" IS NULL`);
        await queryRunner.query(`ALTER TABLE "idempotency_keys" ALTER COLUMN "responseBody" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "idempotency_keys" ALTER COLUMN "responseStatus" SET NOT NULL`);
    }

}
