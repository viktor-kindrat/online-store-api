import type { TransactionContext } from '../../../../shared/application/transaction.js';
import type { Order } from '../../domain/entities/order.js';
import type { OrderStatus } from '../../domain/order-status.js';

export const ORDER_REPOSITORY = 'ORDER_REPOSITORY';

export interface OrderSearchCriteria {
  customerId?: string;
  status?: OrderStatus;
  page: number;
  limit: number;
}

export interface OrderPage {
  orders: Order[];
  total: number;
}

export interface OrderRepository {
  create(order: Order, tx: TransactionContext): Promise<void>;
  findById(id: string): Promise<Order | null>;
  findByIdWithin(id: string, tx: TransactionContext): Promise<Order | null>;
  search(criteria: OrderSearchCriteria): Promise<OrderPage>;
  setStatus(
    orderId: string,
    status: OrderStatus,
    tx: TransactionContext,
  ): Promise<void>;
  recordPayment(order: Order, tx: TransactionContext): Promise<void>;
}
