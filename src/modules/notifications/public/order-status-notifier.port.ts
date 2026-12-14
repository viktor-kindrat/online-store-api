export const ORDER_STATUS_NOTIFIER = 'ORDER_STATUS_NOTIFIER';

export const NOTIFIABLE_ORDER_STATUSES = [
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

export type NotifiableOrderStatus = (typeof NOTIFIABLE_ORDER_STATUSES)[number];

export interface OrderStatusNotice {
  email: string;
  orderNumber: string;
  status: NotifiableOrderStatus;
  refundedMinor?: number;
}

export interface OrderStatusNotifier {
  sendOrderStatus(notice: OrderStatusNotice): Promise<void>;
}

export function isNotifiableOrderStatus(
  status: string,
): status is NotifiableOrderStatus {
  return (NOTIFIABLE_ORDER_STATUSES as readonly string[]).includes(status);
}
