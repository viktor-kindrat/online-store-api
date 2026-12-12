import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class CustomerNotFoundError extends DomainError {
  readonly kind: DomainErrorKind = 'not_found';
  readonly code = 'CUSTOMER_NOT_FOUND';

  constructor() {
    super('Customer not found');
    this.name = 'CustomerNotFoundError';
  }
}
