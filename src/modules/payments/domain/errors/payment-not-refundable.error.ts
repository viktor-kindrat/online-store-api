import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class PaymentNotRefundableError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'PAYMENT_NOT_REFUNDABLE';

  constructor() {
    super('Payment has no captured funds to refund');
    this.name = 'PaymentNotRefundableError';
  }
}
