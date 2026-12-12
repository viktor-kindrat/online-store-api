import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Repository } from 'typeorm';
import { IdempotencyKeyOrmEntity } from './idempotency-key.orm-entity.js';
import type {
  IdempotencyClaim,
  IdempotencyClaimResult,
  IdempotencyStore,
} from './idempotency.store.js';

@Injectable()
export class TypeOrmIdempotencyStore implements IdempotencyStore {
  constructor(
    @InjectRepository(IdempotencyKeyOrmEntity)
    private readonly repository: Repository<IdempotencyKeyOrmEntity>,
  ) {}

  async claim(
    claim: IdempotencyClaim,
    staleBefore: Date,
  ): Promise<IdempotencyClaimResult> {
    const inserted = await this.repository
      .createQueryBuilder()
      .insert()
      .values({
        key: claim.key,
        ownerId: claim.ownerId,
        requestFingerprint: claim.requestFingerprint,
        responseStatus: null,
      })
      .orIgnore()
      .returning(['key'])
      .execute();
    if (inserted.raw.length > 0) {
      return { outcome: 'claimed' };
    }

    const takenOver = await this.repository.update(
      {
        key: claim.key,
        ownerId: claim.ownerId,
        requestFingerprint: claim.requestFingerprint,
        responseStatus: IsNull(),
        createdAt: LessThan(staleBefore),
      },
      { createdAt: new Date() },
    );
    if ((takenOver.affected ?? 0) > 0) {
      return { outcome: 'claimed' };
    }

    const existing = await this.repository.findOneOrFail({
      where: { key: claim.key, ownerId: claim.ownerId },
    });
    if (existing.responseStatus === null) {
      return {
        outcome: 'in_progress',
        requestFingerprint: existing.requestFingerprint,
      };
    }
    return {
      outcome: 'completed',
      response: {
        requestFingerprint: existing.requestFingerprint,
        responseStatus: existing.responseStatus,
        responseBody: existing.responseBody,
      },
    };
  }

  async complete(
    key: string,
    ownerId: string,
    responseStatus: number,
    responseBody: unknown,
  ): Promise<void> {
    await this.repository.update(
      { key, ownerId },
      { responseStatus, responseBody: responseBody as object },
    );
  }

  async release(key: string, ownerId: string): Promise<void> {
    await this.repository.delete({ key, ownerId, responseStatus: IsNull() });
  }
}
