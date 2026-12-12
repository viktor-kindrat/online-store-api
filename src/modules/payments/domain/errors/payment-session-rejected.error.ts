import {
  DomainError,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class PaymentSessionRejectedError extends DomainError {
  readonly kind: DomainErrorKind = 'unavailable';
  readonly code = 'PAYMENT_SESSION_REJECTED';

  constructor() {
    super('The payment provider did not open a payment session');
    this.name = 'PaymentSessionRejectedError';
  }
}
