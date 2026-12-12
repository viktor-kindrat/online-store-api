import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class UnknownPaymentProviderError extends DomainError {
  readonly kind: DomainErrorKind = 'not_found';
  readonly code = 'UNKNOWN_PAYMENT_PROVIDER';

  constructor() {
    super('Unknown payment provider');
    this.name = 'UnknownPaymentProviderError';
  }
}
