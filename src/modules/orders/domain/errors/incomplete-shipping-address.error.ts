import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class IncompleteShippingAddressError extends DomainError {
  readonly kind: DomainErrorKind = 'validation';
  readonly code = 'INCOMPLETE_SHIPPING_ADDRESS';

  constructor() {
    super('Shipping address is incomplete for the selected delivery method');
    this.name = 'IncompleteShippingAddressError';
  }
}
