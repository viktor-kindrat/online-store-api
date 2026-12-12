import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EmailVerificationChallengeRepository } from '../../application/ports/email-verification-challenge.repository.port.js';
import type { EmailVerificationChallenge } from '../../domain/entities/email-verification-challenge.js';
import {
  toEmailVerificationChallengeDomain,
  toEmailVerificationChallengeOrm,
} from './email-verification-challenge.mapper.js';
import { EmailVerificationChallengeOrmEntity } from './email-verification-challenge.orm-entity.js';

@Injectable()
export class TypeOrmEmailVerificationChallengeRepository
  implements EmailVerificationChallengeRepository
{
  constructor(
    @InjectRepository(EmailVerificationChallengeOrmEntity)
    private readonly repository: Repository<EmailVerificationChallengeOrmEntity>,
  ) {}

  async findByUserId(userId: string): Promise<EmailVerificationChallenge | null> {
    const row = await this.repository.findOne({ where: { userId } });
    return row ? toEmailVerificationChallengeDomain(row) : null;
  }

  async save(challenge: EmailVerificationChallenge): Promise<void> {
    await this.repository.save(toEmailVerificationChallengeOrm(challenge));
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repository.delete({ userId });
  }
}
