import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { DeliveryMethodRepository } from '../../application/ports/delivery-method.repository.port.js';
import {
  DeliveryMethod,
  type DeliveryMethodCode,
} from '../../domain/delivery-method.js';
import { DeliveryMethodOrmEntity } from './delivery-method.orm-entity.js';

@Injectable()
export class TypeOrmDeliveryMethodRepository implements DeliveryMethodRepository {
  constructor(
    @InjectRepository(DeliveryMethodOrmEntity)
    private readonly methods: Repository<DeliveryMethodOrmEntity>,
  ) {}

  async listAll(): Promise<DeliveryMethod[]> {
    const rows = await this.methods.find({ order: { sortOrder: 'ASC' } });
    return rows.map(toDomain);
  }

  async findByCode(code: DeliveryMethodCode): Promise<DeliveryMethod | null> {
    const row = await this.methods.findOne({ where: { code } });
    return row ? toDomain(row) : null;
  }

  async save(method: DeliveryMethod): Promise<void> {
    await this.methods.save({
      code: method.code,
      name: method.name,
      feeMinor: method.feeMinor,
      sortOrder: method.sortOrder,
    });
  }
}

function toDomain(row: DeliveryMethodOrmEntity): DeliveryMethod {
  return new DeliveryMethod(row.code, row.name, row.feeMinor, row.sortOrder);
}
