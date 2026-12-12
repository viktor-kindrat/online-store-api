import type { TransactionContext } from '../../../shared/application/transaction.js';
import type { OrderStatus } from '../domain/order-status.js';

export const ORDERS_PORT = 'ORDERS_PORT';

export interface OrderPaymentView {
  id: string;
  number: string;
  customerId: string;
  amountMinor: number;
  status: OrderStatus;
  cancellable: boolean;
}

export type MarkPaidOutcome = 'PAID' | 'ALREADY_PAID' | 'CANCELLED';

export interface OrdersPort {
  getForPayment(orderId: string): Promise<OrderPaymentView | null>;
  markPaid(orderId: string, tx: TransactionContext): Promise<MarkPaidOutcome>;
  cancel(orderId: string, tx: TransactionContext): Promise<void>;
}
