import { describe, expect, it } from 'vitest';
import { IncompleteShippingAddressError } from './errors/incomplete-shipping-address.error.js';
import {
  assertShippingAddressForMethod,
  shippingAddressForMethod,
} from './shipping-address-requirements.js';

describe('assertShippingAddressForMethod', () => {
  it('accepts PICKUP without any address', () => {
    expect(() => assertShippingAddressForMethod('PICKUP', {})).not.toThrow();
  });

  it('accepts POSTAL_SERVICE with a city and a branch', () => {
    expect(() =>
      assertShippingAddressForMethod('POSTAL_SERVICE', {
        city: 'Lviv',
        branch: 'Branch 5',
      }),
    ).not.toThrow();
  });

  it('rejects POSTAL_SERVICE without a branch', () => {
    expect(() =>
      assertShippingAddressForMethod('POSTAL_SERVICE', { city: 'Lviv' }),
    ).toThrow(IncompleteShippingAddressError);
  });

  it('rejects COURIER without a street or postal code', () => {
    expect(() =>
      assertShippingAddressForMethod('COURIER', { city: 'Lviv' }),
    ).toThrow(IncompleteShippingAddressError);
  });

  it('rejects a required field that is blank after trimming', () => {
    expect(() =>
      assertShippingAddressForMethod('POSTAL_SERVICE', {
        city: 'Lviv',
        branch: '   ',
      }),
    ).toThrow(IncompleteShippingAddressError);
  });
});

describe('shippingAddressForMethod', () => {
  it('keeps only trimmed courier fields', () => {
    expect(
      shippingAddressForMethod('COURIER', {
        city: ' Lviv ',
        street: ' Main 1 ',
        postalCode: ' 79000 ',
        branch: 'ignored',
      }),
    ).toEqual({ city: 'Lviv', street: 'Main 1', postalCode: '79000' });
  });

  it('keeps only city and branch for postal service', () => {
    expect(
      shippingAddressForMethod('POSTAL_SERVICE', {
        city: 'Lviv',
        street: 'ignored',
        branch: 'Branch 5',
      }),
    ).toEqual({ city: 'Lviv', branch: 'Branch 5' });
  });

  it('returns an empty object for pickup', () => {
    expect(shippingAddressForMethod('PICKUP', { city: 'Lviv' })).toEqual({});
  });
});
