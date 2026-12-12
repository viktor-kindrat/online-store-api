import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

const MS_PER_SECOND = 1000;

export class VerificationCodeThrottledError extends DomainError {
  readonly kind: DomainErrorKind = 'too_many_requests';
  readonly code = 'VERIFICATION_CODE_THROTTLED';
  override readonly details: DomainErrorDetails;

  constructor(availableAt: Date, now: Date) {
    super('A new verification code cannot be sent yet');
    this.name = 'VerificationCodeThrottledError';
    this.details = {
      retryAfterSeconds: Math.ceil((availableAt.getTime() - now.getTime()) / MS_PER_SECOND),
      resendAvailableAt: availableAt.toISOString(),
    };
  }
}
