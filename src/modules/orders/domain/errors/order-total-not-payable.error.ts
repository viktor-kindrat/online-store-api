import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class OrderTotalNotPayableError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'ORDER_TOTAL_NOT_PAYABLE';

  constructor() {
    super('Order total must be greater than zero');
    this.name = 'OrderTotalNotPayableError';
  }
}
