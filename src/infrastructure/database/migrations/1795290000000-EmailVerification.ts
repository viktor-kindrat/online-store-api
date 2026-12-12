import { MigrationInterface, QueryRunner } from "typeorm";

export class EmailVerification1795290000000 implements MigrationInterface {
    name = 'EmailVerification1795290000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_accounts" ADD "emailVerifiedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`UPDATE "user_accounts" SET "emailVerifiedAt" = "createdAt"`);
        await queryRunner.query(`CREATE TABLE "email_verification_challenges" ("userId" uuid NOT NULL, "codeHash" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "failedAttempts" integer NOT NULL DEFAULT '0', "lastSentAt" TIMESTAMP WITH TIME ZONE NOT NULL, "windowStartedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "sendsInWindow" integer NOT NULL, CONSTRAINT "PK_email_verification_challenges_userId" PRIMARY KEY ("userId"))`);
        await queryRunner.query(`ALTER TABLE "email_verification_challenges" ADD CONSTRAINT "FK_email_verification_challenges_userId" FOREIGN KEY ("userId") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_verification_challenges" DROP CONSTRAINT "FK_email_verification_challenges_userId"`);
        await queryRunner.query(`DROP TABLE "email_verification_challenges"`);
        await queryRunner.query(`ALTER TABLE "user_accounts" DROP COLUMN "emailVerifiedAt"`);
    }

}
