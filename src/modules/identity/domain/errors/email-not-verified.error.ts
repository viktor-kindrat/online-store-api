import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class EmailNotVerifiedError extends DomainError {
  readonly kind: DomainErrorKind = 'forbidden';
  readonly code = 'EMAIL_NOT_VERIFIED';

  constructor() {
    super('Email address must be verified first');
    this.name = 'EmailNotVerifiedError';
  }
}
