export const ORDER_PAID_NOTIFIER = 'ORDER_PAID_NOTIFIER';

export interface OrderPaidNotice {
  email: string;
  orderNumber: string;
  totalMinor: number;
}

export interface OrderPaidNotifier {
  sendOrderPaid(notice: OrderPaidNotice): Promise<void>;
}
