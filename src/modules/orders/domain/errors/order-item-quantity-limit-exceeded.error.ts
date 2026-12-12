import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class OrderItemQuantityLimitExceededError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'ORDER_ITEM_QUANTITY_LIMIT_EXCEEDED';
  override readonly details: DomainErrorDetails;

  constructor(productId: string, maxQuantity: number) {
    super('Product quantity exceeds the per-order limit');
    this.name = 'OrderItemQuantityLimitExceededError';
    this.details = { productId, maxQuantity };
  }
}
