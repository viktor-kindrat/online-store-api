import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type FindOptionsWhere } from 'typeorm';
import type { TransactionContext } from '../../../../shared/application/transaction.js';
import { entityManagerOf } from '../../../../shared/infrastructure/typeorm-unit-of-work.js';
import type { Order } from '../../domain/entities/order.js';
import type { OrderStatus } from '../../domain/order-status.js';
import type {
  OrderPage,
  OrderRepository,
  OrderSearchCriteria,
} from '../../application/ports/order.repository.port.js';
import { OrderItemOrmEntity } from './order-item.orm-entity.js';
import { OrderOrmEntity } from './order.orm-entity.js';
import { toOrderDomain, toOrderItemOrm, toOrderOrm } from './order.mapper.js';

@Injectable()
export class TypeOrmOrderRepository implements OrderRepository {
  constructor(
    @InjectRepository(OrderOrmEntity)
    private readonly orders: Repository<OrderOrmEntity>,
    @InjectRepository(OrderItemOrmEntity)
    private readonly items: Repository<OrderItemOrmEntity>,
  ) {}

  async create(order: Order, tx: TransactionContext): Promise<void> {
    const manager = entityManagerOf(tx);
    await manager.save(toOrderOrm(order));
    await manager.save(
      order.items.map((item) => toOrderItemOrm(order.id, item)),
    );
  }

  async findById(id: string): Promise<Order | null> {
    const row = await this.orders.findOne({ where: { id } });
    if (!row) {
      return null;
    }
    const itemRows = await this.items.find({ where: { orderId: id } });
    return toOrderDomain(row, itemRows);
  }

  async findByIdWithin(id: string, tx: TransactionContext): Promise<Order | null> {
    const manager = entityManagerOf(tx);
    const row = await manager.findOne(OrderOrmEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!row) {
      return null;
    }
    const itemRows = await manager.find(OrderItemOrmEntity, {
      where: { orderId: id },
    });
    return toOrderDomain(row, itemRows);
  }

  async search(criteria: OrderSearchCriteria): Promise<OrderPage> {
    const where: FindOptionsWhere<OrderOrmEntity> = {
      ...(criteria.customerId ? { customerId: criteria.customerId } : {}),
      ...(criteria.status ? { status: criteria.status } : {}),
    };
    const [rows, total] = await this.orders.findAndCount({
      where,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (criteria.page - 1) * criteria.limit,
      take: criteria.limit,
    });
    return { orders: await this.loadWithItems(rows), total };
  }

  async setStatus(
    orderId: string,
    status: OrderStatus,
    tx: TransactionContext,
  ): Promise<void> {
    await entityManagerOf(tx).update(OrderOrmEntity, { id: orderId }, { status });
  }

  async recordPayment(order: Order, tx: TransactionContext): Promise<void> {
    await entityManagerOf(tx).update(
      OrderOrmEntity,
      { id: order.id },
      { status: order.status, paidAt: order.paidAt },
    );
  }

  private async loadWithItems(rows: OrderOrmEntity[]): Promise<Order[]> {
    if (rows.length === 0) {
      return [];
    }
    const itemRows = await this.items.find({
      where: { orderId: In(rows.map((row) => row.id)) },
    });
    const itemsByOrder = new Map<string, OrderItemOrmEntity[]>();
    for (const item of itemRows) {
      const bucket = itemsByOrder.get(item.orderId) ?? [];
      bucket.push(item);
      itemsByOrder.set(item.orderId, bucket);
    }
    return rows.map((row) => toOrderDomain(row, itemsByOrder.get(row.id) ?? []));
  }
}
