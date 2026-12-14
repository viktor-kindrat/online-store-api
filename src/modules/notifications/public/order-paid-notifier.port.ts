import type { OrderEmailLine } from './order-email-line.js';

export const ORDER_PAID_NOTIFIER = 'ORDER_PAID_NOTIFIER';

export interface OrderPaidNotice {
  email: string;
  orderNumber: string;
  lines: readonly OrderEmailLine[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export interface OrderPaidNotifier {
  sendOrderPaid(notice: OrderPaidNotice): Promise<void>;
}
