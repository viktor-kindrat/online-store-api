import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OrderNumber } from '../../domain/order-number.js';
import type { OrderNumberGenerator } from '../../application/ports/order-number.generator.port.js';

export const ORDER_NUMBER_SEQUENCE = 'order_number_seq';

@Injectable()
export class PostgresOrderNumberGenerator implements OrderNumberGenerator {
  constructor(private readonly dataSource: DataSource) {}

  async next(): Promise<OrderNumber> {
    const [row] = await this.dataSource.query<Array<{ value: string }>>(
      `SELECT nextval('${ORDER_NUMBER_SEQUENCE}') AS value`,
    );
    if (!row) {
      throw new Error(`Sequence ${ORDER_NUMBER_SEQUENCE} returned no value`);
    }
    return OrderNumber.of(Number(row.value));
  }
}
