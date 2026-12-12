import { Inject, Injectable } from '@nestjs/common';
import type {
  UserContact,
  UserDirectory,
} from '../../public/user-directory.port.js';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccountRepository,
} from '../ports/user-account.repository.port.js';

@Injectable()
export class UserDirectoryFacade implements UserDirectory {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY)
    private readonly users: UserAccountRepository,
  ) {}

  async findContact(userId: string): Promise<UserContact | null> {
    const user = await this.users.findById(userId);
    return user ? { id: user.id, email: user.email } : null;
  }
}
