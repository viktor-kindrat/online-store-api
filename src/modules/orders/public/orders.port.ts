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

export interface OrderReceiptLine {
  name: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export interface OrderReceiptView {
  id: string;
  number: string;
  customerId: string;
  lines: OrderReceiptLine[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export type MarkPaidOutcome = 'PAID' | 'ALREADY_PAID' | 'CANCELLED';

export interface OrdersPort {
  getForPayment(orderId: string): Promise<OrderPaymentView | null>;
  getReceipt(orderId: string): Promise<OrderReceiptView | null>;
  markPaid(orderId: string, tx: TransactionContext): Promise<MarkPaidOutcome>;
  cancel(orderId: string, tx: TransactionContext): Promise<void>;
}
