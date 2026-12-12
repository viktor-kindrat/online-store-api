import type { OrderNumber } from '../../domain/order-number.js';

export const ORDER_NUMBER_GENERATOR = 'ORDER_NUMBER_GENERATOR';

export interface OrderNumberGenerator {
  next(): Promise<OrderNumber>;
}
