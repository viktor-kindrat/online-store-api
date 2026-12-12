import { Inject, Injectable } from '@nestjs/common';
import { PromotionNotFoundError } from '../../domain/errors/promotion-not-found.error.js';
import {
  PROMOTION_REPOSITORY,
  type PromotionRepository,
} from '../ports/promotion.repository.port.js';
import { toPromotionView, type PromotionView } from '../results/promotion-view.js';

export interface UpdatePromotionCommand {
  value?: number;
  minOrderMinor?: number;
  expiresAt?: string;
  usageLimit?: number;
}

@Injectable()
export class UpdatePromotionUseCase {
  constructor(
    @Inject(PROMOTION_REPOSITORY)
    private readonly promotions: PromotionRepository,
  ) {}

  async execute(
    id: string,
    command: UpdatePromotionCommand,
  ): Promise<PromotionView> {
    const promotion = await this.promotions.findById(id);
    if (!promotion) {
      throw new PromotionNotFoundError();
    }
    promotion.update({
      value: command.value,
      minOrderMinor: command.minOrderMinor,
      expiresAt:
        command.expiresAt === undefined ? undefined : new Date(command.expiresAt),
      usageLimit: command.usageLimit,
    });
    await this.promotions.save(promotion);
    return toPromotionView(promotion);
  }
}
