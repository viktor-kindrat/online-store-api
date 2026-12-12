import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class VerificationAttemptsExceededError extends DomainError {
  readonly kind: DomainErrorKind = 'too_many_requests';
  readonly code = 'VERIFICATION_ATTEMPTS_EXCEEDED';

  constructor() {
    super('Too many invalid attempts, request a new verification code');
    this.name = 'VerificationAttemptsExceededError';
  }
}
