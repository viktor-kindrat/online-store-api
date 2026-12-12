import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class InvalidVerificationCodeError extends DomainError {
  readonly kind: DomainErrorKind = 'validation';
  readonly code = 'INVALID_VERIFICATION_CODE';

  constructor() {
    super('Verification code is invalid');
    this.name = 'InvalidVerificationCodeError';
  }
}
