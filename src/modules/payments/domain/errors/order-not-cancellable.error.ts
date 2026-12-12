import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class OrderNotCancellableError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'ORDER_NOT_CANCELLABLE';

  constructor() {
    super('Order can no longer be cancelled');
    this.name = 'OrderNotCancellableError';
  }
}
