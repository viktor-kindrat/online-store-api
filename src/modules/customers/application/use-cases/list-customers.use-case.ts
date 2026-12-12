import { Inject, Injectable } from '@nestjs/common';
import { buildPaginatedResult } from '../../../../shared/application/pagination.js';
import {
  USER_DIRECTORY,
  type UserDirectory,
} from '../../../identity/public/index.js';
import {
  CUSTOMER_PROFILE_REPOSITORY,
  type CustomerProfileRepository,
} from '../ports/customer-profile.repository.port.js';
import {
  toCustomerDetailsView,
  type CustomerListResponse,
} from '../results/customer-views.js';

export interface ListCustomersQuery {
  page: number;
  limit: number;
  search?: string;
}

@Injectable()
export class ListCustomersUseCase {
  constructor(
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(CUSTOMER_PROFILE_REPOSITORY)
    private readonly profiles: CustomerProfileRepository,
  ) {}

  async execute(query: ListCustomersQuery): Promise<CustomerListResponse> {
    const { accounts, total } = await this.users.searchCustomers(query);
    const profiles = await this.profiles.findByUserIds(
      accounts.map((account) => account.id),
    );
    const profileByUser = new Map(
      profiles.map((profile) => [profile.userId, profile]),
    );
    return buildPaginatedResult(
      accounts.map((account) =>
        toCustomerDetailsView(account, profileByUser.get(account.id) ?? null),
      ),
      total,
      query.page,
      query.limit,
    );
  }
}
