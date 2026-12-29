import { MigrationInterface, QueryRunner } from "typeorm";

export class EmailChangeRequests1795360000000 implements MigrationInterface {
    name = 'EmailChangeRequests1795360000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "email_change_requests" ("userId" uuid NOT NULL, "codeHash" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "failedAttempts" integer NOT NULL DEFAULT '0', "lastSentAt" TIMESTAMP WITH TIME ZONE NOT NULL, "windowStartedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "sendsInWindow" integer NOT NULL, "newEmail" character varying(320) NOT NULL, CONSTRAINT "PK_email_change_requests_userId" PRIMARY KEY ("userId"))`);
        await queryRunner.query(`ALTER TABLE "email_change_requests" ADD CONSTRAINT "FK_email_change_requests_userId" FOREIGN KEY ("userId") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_change_requests" DROP CONSTRAINT "FK_email_change_requests_userId"`);
        await queryRunner.query(`DROP TABLE "email_change_requests"`);
    }

}
