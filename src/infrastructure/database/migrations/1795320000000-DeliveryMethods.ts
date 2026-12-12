import { MigrationInterface, QueryRunner } from "typeorm";

export class DeliveryMethods1795320000000 implements MigrationInterface {
    name = 'DeliveryMethods1795320000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "delivery_methods" ("code" character varying(30) NOT NULL, "name" character varying(100) NOT NULL, "feeMinor" integer NOT NULL, "sortOrder" integer NOT NULL, CONSTRAINT "CHK_delivery_methods_fee_non_negative" CHECK ("feeMinor" >= 0), CONSTRAINT "PK_delivery_methods_code" PRIMARY KEY ("code"))`);
        await queryRunner.query(`INSERT INTO "delivery_methods" ("code", "name", "feeMinor", "sortOrder") VALUES ('COURIER', 'Кур''єрська доставка', 5000, 1), ('POSTAL_SERVICE', 'Поштова служба', 3000, 2), ('PICKUP', 'Самовивіз', 0, 3)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "delivery_methods"`);
    }

}
