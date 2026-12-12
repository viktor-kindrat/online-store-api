import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'email_verification_challenges' })
export class EmailVerificationChallengeOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 64 })
  codeHash!: string;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ type: 'integer', default: 0 })
  failedAttempts!: number;

  @Column({ type: 'timestamptz' })
  lastSentAt!: Date;

  @Column({ type: 'timestamptz' })
  windowStartedAt!: Date;

  @Column({ type: 'integer' })
  sendsInWindow!: number;
}
