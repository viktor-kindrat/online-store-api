import { Inject, Injectable } from '@nestjs/common';
import type {
  CustomerAccountPage,
  CustomerAccountSearch,
  UserContact,
  UserDirectory,
} from '../../public/user-directory.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type RegisteredUserAccount,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';

@Injectable()
export class UserDirectoryFacade implements UserDirectory {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
  ) {}

  async findContact(userId: string): Promise<UserContact | null> {
    const registered = await this.users.findRegisteredById(userId);
    return registered ? toContact(registered) : null;
  }

  async searchCustomers(
    criteria: CustomerAccountSearch,
  ): Promise<CustomerAccountPage> {
    const { accounts, total } = await this.users.search({
      role: 'CUSTOMER',
      page: criteria.page,
      limit: criteria.limit,
      ...(criteria.search ? { emailContains: criteria.search } : {}),
    });
    return { accounts: accounts.map(toContact), total };
  }
}

function toContact({ account, registeredAt }: RegisteredUserAccount): UserContact {
  return {
    id: account.id,
    email: account.email,
    emailVerified: account.isEmailVerified,
    registeredAt,
  };
}
