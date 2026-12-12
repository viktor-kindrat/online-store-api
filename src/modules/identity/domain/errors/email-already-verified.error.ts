import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class EmailAlreadyVerifiedError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'EMAIL_ALREADY_VERIFIED';

  constructor() {
    super('Email is already verified');
    this.name = 'EmailAlreadyVerifiedError';
  }
}
