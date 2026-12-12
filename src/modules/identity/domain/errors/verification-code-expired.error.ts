import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class VerificationCodeExpiredError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'VERIFICATION_CODE_EXPIRED';

  constructor() {
    super('Verification code has expired');
    this.name = 'VerificationCodeExpiredError';
  }
}
