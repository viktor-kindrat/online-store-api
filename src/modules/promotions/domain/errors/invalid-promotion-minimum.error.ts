import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class InvalidPromotionMinimumError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'INVALID_PROMOTION_MINIMUM';
  override readonly details: DomainErrorDetails;

  constructor(maxMinOrderMinor: number) {
    super(`Minimum order amount must be between 0 and ${maxMinOrderMinor}`);
    this.name = 'InvalidPromotionMinimumError';
    this.details = { maxMinOrderMinor };
  }
}
