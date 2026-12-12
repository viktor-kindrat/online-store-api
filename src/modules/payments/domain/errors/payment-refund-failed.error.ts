import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class PaymentRefundFailedError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'PAYMENT_REFUND_FAILED';

  constructor() {
    super('Payment provider declined the refund');
    this.name = 'PaymentRefundFailedError';
  }
}
