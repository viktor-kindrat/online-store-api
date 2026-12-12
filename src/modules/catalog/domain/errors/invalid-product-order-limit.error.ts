import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';
import { CATALOG_LIMITS } from '../catalog.constants.js';

export class InvalidProductOrderLimitError extends DomainError {
  readonly kind: DomainErrorKind = 'unprocessable';
  readonly code = 'INVALID_PRODUCT_ORDER_LIMIT';

  constructor() {
    super(
      `Per-order limit must be between 1 and ${CATALOG_LIMITS.MAX_PER_ORDER}`,
    );
    this.name = 'InvalidProductOrderLimitError';
  }
}
