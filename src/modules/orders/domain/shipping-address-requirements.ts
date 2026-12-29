import type { DeliveryMethodCode } from './delivery-method.js';
import { IncompleteShippingAddressError } from './errors/incomplete-shipping-address.error.js';
import type { ShippingAddress } from './shipping-address.js';

const REQUIRED_FIELDS: Record<DeliveryMethodCode, readonly (keyof ShippingAddress)[]> = {
  COURIER: ['city', 'street', 'postalCode'],
  POSTAL_SERVICE: ['city', 'branch'],
  PICKUP: [],
};

export function assertShippingAddressForMethod(
  method: DeliveryMethodCode,
  address: ShippingAddress,
): void {
  for (const field of REQUIRED_FIELDS[method]) {
    if (!address[field]?.trim()) {
      throw new IncompleteShippingAddressError();
    }
  }
}

export function shippingAddressForMethod(
  method: DeliveryMethodCode,
  address: ShippingAddress,
): ShippingAddress {
  const result: ShippingAddress = {};
  for (const field of REQUIRED_FIELDS[method]) {
    const value = address[field]?.trim();
    if (value) {
      result[field] = value;
    }
  }
  return result;
}
