import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { TransactionContext } from '../../../../shared/application/transaction.js';
import { entityManagerOf } from '../../../../shared/infrastructure/typeorm-unit-of-work.js';
import {
  ACTIVE_REDEMPTION_STATUSES,
  type PromotionRedemption,
  type RedemptionStatus,
} from '../../domain/entities/promotion-redemption.js';
import type { Promotion } from '../../domain/entities/promotion.js';
import type { PromotionRepository } from '../../application/ports/promotion.repository.port.js';
import { PromotionRedemptionOrmEntity } from './promotion-redemption.orm-entity.js';
import { PromotionOrmEntity } from './promotion.orm-entity.js';
import { toPromotionDomain, toPromotionOrm } from './promotion.mapper.js';

@Injectable()
export class TypeOrmPromotionRepository implements PromotionRepository {
  constructor(
    @InjectRepository(PromotionOrmEntity)
    private readonly promotions: Repository<PromotionOrmEntity>,
    @InjectRepository(PromotionRedemptionOrmEntity)
    private readonly redemptions: Repository<PromotionRedemptionOrmEntity>,
  ) {}

  async findByCode(code: string): Promise<Promotion | null> {
    const row = await this.promotions.findOne({ where: { code } });
    return row ? toPromotionDomain(row) : null;
  }

  async findById(id: string): Promise<Promotion | null> {
    const row = await this.promotions.findOne({ where: { id } });
    return row ? toPromotionDomain(row) : null;
  }

  async save(promotion: Promotion): Promise<void> {
    await this.promotions.save(toPromotionOrm(promotion));
  }

  async findByIdForUpdate(
    id: string,
    tx: TransactionContext,
  ): Promise<Promotion | null> {
    const row = await entityManagerOf(tx).findOne(PromotionOrmEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    return row ? toPromotionDomain(row) : null;
  }

  async countActiveRedemptions(
    promotionId: string,
    tx?: TransactionContext,
  ): Promise<number> {
    const manager = tx ? entityManagerOf(tx) : this.redemptions.manager;
    return manager.count(PromotionRedemptionOrmEntity, {
      where: { promotionId, status: In([...ACTIVE_REDEMPTION_STATUSES]) },
    });
  }

  async addRedemption(
    redemption: PromotionRedemption,
    tx: TransactionContext,
  ): Promise<void> {
    await entityManagerOf(tx).insert(PromotionRedemptionOrmEntity, {
      id: redemption.id,
      promotionId: redemption.promotionId,
      orderId: redemption.orderId,
      status: redemption.status,
    });
  }

  async changeRedemptionStatus(
    orderId: string,
    from: readonly RedemptionStatus[],
    to: RedemptionStatus,
    tx: TransactionContext,
  ): Promise<void> {
    await entityManagerOf(tx).update(
      PromotionRedemptionOrmEntity,
      { orderId, status: In([...from]) },
      { status: to },
    );
  }

  async listAll(): Promise<Promotion[]> {
    const rows = await this.promotions.find({ order: { code: 'ASC' } });
    return rows.map(toPromotionDomain);
  }
}
