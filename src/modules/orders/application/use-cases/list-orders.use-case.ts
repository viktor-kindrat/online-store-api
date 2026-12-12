import { Inject, Injectable } from '@nestjs/common';
import { buildPaginatedResult } from '../../../../shared/application/pagination.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';
import type { OrderListResponse } from '../results/order-list-response.js';
import { toOrderView } from '../results/order-view.js';

export interface ListOrdersQuery {
  customerId: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(query: ListOrdersQuery): Promise<OrderListResponse> {
    const { orders, total } = await this.orders.search(query);
    return buildPaginatedResult(
      orders.map(toOrderView),
      total,
      query.page,
      query.limit,
    );
  }
}
