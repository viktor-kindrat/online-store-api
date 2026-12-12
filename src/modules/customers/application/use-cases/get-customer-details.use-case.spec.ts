import { describe, expect, it, vi } from 'vitest';
import type { UserContact, UserDirectory } from '../../../identity/public/index.js';
import { CustomerProfile } from '../../domain/entities/customer-profile.js';
import { CustomerNotFoundError } from '../../domain/errors/customer-not-found.error.js';
import type { CustomerProfileRepository } from '../ports/customer-profile.repository.port.js';
import { GetCustomerDetailsUseCase } from './get-customer-details.use-case.js';

const REGISTERED_AT = new Date('2026-11-01T10:00:00.000Z');

function contactOf(id: string, email: string): UserContact {
  return { id, email, emailVerified: true, registeredAt: REGISTERED_AT };
}

function setup(contact: UserContact | null, profile: CustomerProfile | null) {
  const users: UserDirectory = {
    findContact: vi.fn<UserDirectory['findContact']>().mockResolvedValue(contact),
    searchCustomers: vi.fn<UserDirectory['searchCustomers']>(),
  };
  const profiles = {
    findByUserId: vi.fn<CustomerProfileRepository['findByUserId']>().mockResolvedValue(profile),
    findByUserIds: vi.fn<CustomerProfileRepository['findByUserIds']>(),
    save: vi.fn<CustomerProfileRepository['save']>(),
  };
  return { useCase: new GetCustomerDetailsUseCase(users, profiles), profiles };
}

describe('GetCustomerDetailsUseCase', () => {
  it('combines account contact with profile data', async () => {
    const profile = new CustomerProfile('profile-1', 'user-1', 'Олена', 'Коваль', '+380501112233');
    const { useCase } = setup(contactOf('user-1', 'olena@example.com'), profile);

    await expect(useCase.execute('user-1')).resolves.toEqual({
      userId: 'user-1',
      email: 'olena@example.com',
      emailVerified: true,
      registeredAt: REGISTERED_AT.toISOString(),
      firstName: 'Олена',
      lastName: 'Коваль',
      phone: '+380501112233',
    });
  });

  it('returns empty profile fields without creating a profile', async () => {
    const { useCase, profiles } = setup(contactOf('user-1', 'olena@example.com'), null);

    const details = await useCase.execute('user-1');

    expect(details).toMatchObject({ firstName: null, lastName: null, phone: null });
    expect(profiles.save).not.toHaveBeenCalled();
  });

  it('rejects an unknown customer', async () => {
    const { useCase } = setup(null, null);

    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(CustomerNotFoundError);
  });
});
