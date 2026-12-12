import { Inject, Injectable } from '@nestjs/common';
import { buildPaginatedResult } from '../../../../shared/application/pagination.js';
import type { OrderStatus } from '../../domain/order-status.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';
import { toAdminOrderView } from '../results/admin-order-view.js';
import type { AdminOrderListResponse } from '../results/order-list-response.js';

export interface ListAllOrdersQuery {
  page: number;
  limit: number;
  status?: OrderStatus;
  customerId?: string;
}

@Injectable()
export class ListAllOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(query: ListAllOrdersQuery): Promise<AdminOrderListResponse> {
    const { orders, total } = await this.orders.search(query);
    return buildPaginatedResult(
      orders.map(toAdminOrderView),
      total,
      query.page,
      query.limit,
    );
  }
}
