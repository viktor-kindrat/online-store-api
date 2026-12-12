import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class InvalidPromotionValueError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'INVALID_PROMOTION_VALUE';
  override readonly details: DomainErrorDetails;

  constructor(maxValue: number) {
    super(`Discount value must be between 1 and ${maxValue}`);
    this.name = 'InvalidPromotionValueError';
    this.details = { maxValue };
  }
}
