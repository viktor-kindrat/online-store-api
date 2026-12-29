import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type { UserAccount } from '../../domain/entities/user-account.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import { containsPattern } from '../../../../shared/infrastructure/like-pattern.js';
import type {
  RegisteredUserAccount,
  UserAccountPage,
  UserAccountRepository,
  UserAccountSearch,
} from '../../application/ports/user-account.repository.port.js';
import { UserAccountOrmEntity } from './user-account.orm-entity.js';
import {
  toUserAccountDomain,
  toUserAccountOrm,
} from './user-account.mapper.js';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class TypeOrmUserAccountRepository implements UserAccountRepository {
  constructor(
    @InjectRepository(UserAccountOrmEntity)
    private readonly repository: Repository<UserAccountOrmEntity>,
  ) {}

  async findByEmail(email: string): Promise<UserAccount | null> {
    const row = await this.repository.findOne({ where: { email } });
    return row ? toUserAccountDomain(row) : null;
  }

  async findById(id: string): Promise<UserAccount | null> {
    const row = await this.repository.findOne({ where: { id } });
    return row ? toUserAccountDomain(row) : null;
  }

  async findRegisteredById(id: string): Promise<RegisteredUserAccount | null> {
    const row = await this.repository.findOne({ where: { id } });
    return row ? toRegisteredAccount(row) : null;
  }

  async search(criteria: UserAccountSearch): Promise<UserAccountPage> {
    const query = this.repository
      .createQueryBuilder('account')
      .where('account.role = :role', { role: criteria.role });
    if (criteria.emailContains) {
      query.andWhere('account.email ILIKE :email', {
        email: containsPattern(criteria.emailContains),
      });
    }
    const [rows, total] = await query
      .orderBy('account.createdAt', 'DESC')
      .addOrderBy('account.id', 'DESC')
      .skip((criteria.page - 1) * criteria.limit)
      .take(criteria.limit)
      .getManyAndCount();
    return { accounts: rows.map(toRegisteredAccount), total };
  }

  async save(user: UserAccount): Promise<void> {
    try {
      await this.repository.save(toUserAccountOrm(user));
    } catch (error) {
      throw isUniqueViolation(error) ? new EmailAlreadyRegisteredError() : error;
    }
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
  );
}

function toRegisteredAccount(row: UserAccountOrmEntity): RegisteredUserAccount {
  return { account: toUserAccountDomain(row), registeredAt: row.createdAt };
}
