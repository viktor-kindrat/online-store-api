import { Column, Entity } from 'typeorm';
import { EmailVerificationChallengeOrmEntity } from './email-verification-challenge.orm-entity.js';

@Entity({ name: 'email_change_requests' })
export class EmailChangeRequestOrmEntity extends EmailVerificationChallengeOrmEntity {
  @Column({ type: 'varchar', length: 320 })
  newEmail!: string;
}
