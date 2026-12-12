import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../ports/order.repository.port.js';
import {
  toAdminOrderView,
  type AdminOrderView,
} from '../results/admin-order-view.js';

@Injectable()
export class ListAllOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(): Promise<AdminOrderView[]> {
    const orders = await this.orders.findAll();
    return orders.map(toAdminOrderView);
  }
}
