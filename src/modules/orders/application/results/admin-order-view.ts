import type { Order } from '../../domain/entities/order.js';
import type { OrderMediaUrlNormalizer } from '../services/order-media-url.normalizer.js';
import { OrderView, toOrderView } from './order-view.js';

export class AdminOrderView extends OrderView {
  customerId: string;
}

export function toAdminOrderView(
  order: Order,
  media: OrderMediaUrlNormalizer,
): AdminOrderView {
  return Object.assign(toOrderView(order, media), {
    customerId: order.customerId,
  });
}
