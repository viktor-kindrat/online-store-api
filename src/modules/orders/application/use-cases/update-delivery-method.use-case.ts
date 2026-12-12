import { Inject, Injectable } from '@nestjs/common';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';
import { DeliveryMethodUnavailableError } from '../../domain/errors/delivery-method-unavailable.error.js';
import {
  DELIVERY_METHOD_REPOSITORY,
  type DeliveryMethodRepository,
} from '../ports/delivery-method.repository.port.js';
import {
  toDeliveryMethodView,
  type DeliveryMethodView,
} from '../results/delivery-method-view.js';

export interface UpdateDeliveryMethodCommand {
  code: DeliveryMethodCode;
  name?: string | undefined;
  feeMinor?: number | undefined;
}

@Injectable()
export class UpdateDeliveryMethodUseCase {
  constructor(
    @Inject(DELIVERY_METHOD_REPOSITORY)
    private readonly methods: DeliveryMethodRepository,
  ) {}

  async execute(command: UpdateDeliveryMethodCommand): Promise<DeliveryMethodView> {
    const method = await this.methods.findByCode(command.code);
    if (!method) {
      throw new DeliveryMethodUnavailableError();
    }
    const revised = method.revise({
      ...(command.name !== undefined ? { name: command.name } : {}),
      ...(command.feeMinor !== undefined ? { feeMinor: command.feeMinor } : {}),
    });
    await this.methods.save(revised);
    return toDeliveryMethodView(revised);
  }
}
