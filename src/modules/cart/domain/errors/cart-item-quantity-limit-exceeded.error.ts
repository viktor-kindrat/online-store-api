import {
  DomainError,
  type DomainErrorDetails,
  type DomainErrorKind,
} from '../../../../shared/domain/domain-error.js';

export class CartItemQuantityLimitExceededError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'CART_ITEM_QUANTITY_LIMIT_EXCEEDED';
  override readonly details: DomainErrorDetails;

  constructor(productId: string, maxQuantity: number) {
    super('Product quantity exceeds the per-order limit');
    this.name = 'CartItemQuantityLimitExceededError';
    this.details = { productId, maxQuantity };
  }
}
