import type { UserContact } from '../../../identity/public/index.js';
import type { CustomerAddress } from '../../domain/entities/customer-address.js';
import type { CustomerProfile } from '../../domain/entities/customer-profile.js';

export class CustomerProfileView {
  id: string;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
}

export class CustomerAddressView {
  id: string;
  city: string;
  street: string;
  postalCode: string;
}

export class CustomerDetailsView {
  userId: string;
  email: string;
  emailVerified: boolean;
  registeredAt: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
}

export class CustomerListResponse {
  items: CustomerDetailsView[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function toCustomerDetailsView(
  contact: UserContact,
  profile: CustomerProfile | null,
): CustomerDetailsView {
  return {
    userId: contact.id,
    email: contact.email,
    emailVerified: contact.emailVerified,
    registeredAt: contact.registeredAt.toISOString(),
    firstName: profile?.firstName ?? null,
    lastName: profile?.lastName ?? null,
    phone: profile?.phone ?? null,
  };
}

export function toCustomerProfileView(
  profile: CustomerProfile,
): CustomerProfileView {
  return {
    id: profile.id,
    userId: profile.userId,
    firstName: profile.firstName,
    lastName: profile.lastName,
    phone: profile.phone,
  };
}

export function toCustomerAddressView(
  address: CustomerAddress,
): CustomerAddressView {
  return {
    id: address.id,
    city: address.city,
    street: address.street,
    postalCode: address.postalCode,
  };
}
