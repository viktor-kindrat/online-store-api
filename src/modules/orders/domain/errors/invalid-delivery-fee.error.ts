import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class InvalidDeliveryFeeError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'INVALID_DELIVERY_FEE';

  constructor() {
    super('Delivery fee must be a non-negative whole amount within the allowed range');
    this.name = 'InvalidDeliveryFeeError';
  }
}
