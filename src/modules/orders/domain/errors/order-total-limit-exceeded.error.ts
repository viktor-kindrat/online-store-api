import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class OrderTotalLimitExceededError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'ORDER_TOTAL_LIMIT_EXCEEDED';
  override readonly details: DomainErrorDetails;

  constructor(maxSubtotalMinor: number) {
    super('Order subtotal exceeds the maximum allowed amount');
    this.name = 'OrderTotalLimitExceededError';
    this.details = { maxSubtotalMinor };
  }
}
