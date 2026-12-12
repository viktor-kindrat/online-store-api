import { Inject, Injectable } from '@nestjs/common';
import {
  USER_DIRECTORY,
  type UserDirectory,
} from '../../../identity/public/index.js';
import { CustomerNotFoundError } from '../../domain/errors/customer-not-found.error.js';
import {
  CUSTOMER_PROFILE_REPOSITORY,
  type CustomerProfileRepository,
} from '../ports/customer-profile.repository.port.js';
import {
  toCustomerDetailsView,
  type CustomerDetailsView,
} from '../results/customer-views.js';

@Injectable()
export class GetCustomerDetailsUseCase {
  constructor(
    @Inject(USER_DIRECTORY) private readonly users: UserDirectory,
    @Inject(CUSTOMER_PROFILE_REPOSITORY)
    private readonly profiles: CustomerProfileRepository,
  ) {}

  async execute(userId: string): Promise<CustomerDetailsView> {
    const [contact, profile] = await Promise.all([
      this.users.findContact(userId),
      this.profiles.findByUserId(userId),
    ]);
    if (!contact) {
      throw new CustomerNotFoundError();
    }
    return toCustomerDetailsView(contact, profile);
  }
}
