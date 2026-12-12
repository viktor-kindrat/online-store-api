export const USER_DIRECTORY = 'USER_DIRECTORY';

export interface UserContact {
  id: string;
  email: string;
  emailVerified: boolean;
  registeredAt: Date;
}

export interface CustomerAccountSearch {
  page: number;
  limit: number;
  search?: string;
}

export interface CustomerAccountPage {
  accounts: UserContact[];
  total: number;
}

export interface UserDirectory {
  findContact(userId: string): Promise<UserContact | null>;
  searchCustomers(criteria: CustomerAccountSearch): Promise<CustomerAccountPage>;
}
