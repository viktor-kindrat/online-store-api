import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EmailChangeRequestRepository } from '../../application/ports/email-change-request.repository.port.js';
import { EmailChangeRequest } from '../../domain/entities/email-change-request.js';
import { EmailChangeRequestOrmEntity } from './email-change-request.orm-entity.js';
import {
  toEmailVerificationChallengeDomain,
  toEmailVerificationChallengeOrm,
} from './email-verification-challenge.mapper.js';

@Injectable()
export class TypeOrmEmailChangeRequestRepository implements EmailChangeRequestRepository {
  constructor(
    @InjectRepository(EmailChangeRequestOrmEntity)
    private readonly repository: Repository<EmailChangeRequestOrmEntity>,
  ) {}

  async findByUserId(userId: string): Promise<EmailChangeRequest | null> {
    const row = await this.repository.findOne({ where: { userId } });
    return row
      ? new EmailChangeRequest(row.newEmail, toEmailVerificationChallengeDomain(row))
      : null;
  }

  async save(request: EmailChangeRequest): Promise<void> {
    const row = Object.assign(
      new EmailChangeRequestOrmEntity(),
      toEmailVerificationChallengeOrm(request.challenge),
      { newEmail: request.newEmail },
    );
    await this.repository.save(row);
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repository.delete({ userId });
  }
}
