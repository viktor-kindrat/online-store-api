import type { UserAccount } from '../../domain/entities/user-account.js';
import type { UserRole } from '../../domain/user-role.js';

export const USER_ACCOUNT_REPOSITORY = 'USER_ACCOUNT_REPOSITORY';

export interface UserAccountSearch {
  role: UserRole;
  page: number;
  limit: number;
  emailContains?: string;
}

export interface RegisteredUserAccount {
  account: UserAccount;
  registeredAt: Date;
}

export interface UserAccountPage {
  accounts: RegisteredUserAccount[];
  total: number;
}

export interface UserAccountRepository {
  findByEmail(email: string): Promise<UserAccount | null>;
  findById(id: string): Promise<UserAccount | null>;
  findRegisteredById(id: string): Promise<RegisteredUserAccount | null>;
  search(criteria: UserAccountSearch): Promise<UserAccountPage>;
  save(user: UserAccount): Promise<void>;
}
