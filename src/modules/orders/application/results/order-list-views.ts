import { AdminOrderView } from './admin-order-view.js';
import { OrderView } from './order-view.js';

export class OrderListResponse {
  items: OrderView[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class AdminOrderListResponse {
  items: AdminOrderView[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
