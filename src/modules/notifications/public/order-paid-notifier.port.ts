export const ORDER_PAID_NOTIFIER = 'ORDER_PAID_NOTIFIER';

export interface OrderPaidLine {
  name: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export interface OrderPaidNotice {
  email: string;
  orderNumber: string;
  lines: readonly OrderPaidLine[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export interface OrderPaidNotifier {
  sendOrderPaid(notice: OrderPaidNotice): Promise<void>;
}
