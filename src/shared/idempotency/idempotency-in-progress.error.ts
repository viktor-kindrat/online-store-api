import { DomainError, type DomainErrorKind } from '../domain/domain-error.js';

export class IdempotencyRequestInProgressError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'IDEMPOTENCY_REQUEST_IN_PROGRESS';

  constructor() {
    super('A request with this idempotency key is still being processed');
    this.name = 'IdempotencyRequestInProgressError';
  }
}
