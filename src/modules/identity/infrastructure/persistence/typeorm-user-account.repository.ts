import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { UserAccount } from '../../domain/entities/user-account.js';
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
    await this.repository.save(toUserAccountOrm(user));
  }
}

function toRegisteredAccount(row: UserAccountOrmEntity): RegisteredUserAccount {
  return { account: toUserAccountDomain(row), registeredAt: row.createdAt };
}
