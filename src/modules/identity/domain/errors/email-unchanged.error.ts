import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class EmailUnchangedError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'EMAIL_UNCHANGED';

  constructor() {
    super('The new email matches the current one');
    this.name = 'EmailUnchangedError';
  }
}
