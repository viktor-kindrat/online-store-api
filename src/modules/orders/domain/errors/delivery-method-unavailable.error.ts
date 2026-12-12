import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class DeliveryMethodUnavailableError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'DELIVERY_METHOD_UNAVAILABLE';

  constructor() {
    super('The selected delivery method is not available');
    this.name = 'DeliveryMethodUnavailableError';
  }
}
