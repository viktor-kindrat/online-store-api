import type { Order } from '../../domain/entities/order.js';
import { OrderView, toOrderView } from './order-view.js';

export class AdminOrderView extends OrderView {
  customerId: string;
}

export function toAdminOrderView(order: Order): AdminOrderView {
  return Object.assign(toOrderView(order), { customerId: order.customerId });
}
