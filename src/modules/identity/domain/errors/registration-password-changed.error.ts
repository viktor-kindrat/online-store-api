import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class RegistrationPasswordChangedError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'REGISTRATION_PASSWORD_CHANGED';

  constructor() {
    super('The registration was submitted again with another password; register again');
    this.name = 'RegistrationPasswordChangedError';
  }
}
