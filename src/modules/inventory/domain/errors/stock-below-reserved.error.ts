import { DomainError, type DomainErrorKind } from '../../../../shared/domain/domain-error.js';

export class StockBelowReservedError extends DomainError {
  readonly kind: DomainErrorKind = 'conflict';
  readonly code = 'STOCK_BELOW_RESERVED';

  constructor() {
    super('Stock on hand cannot drop below the quantity reserved by open orders');
    this.name = 'StockBelowReservedError';
  }
}
