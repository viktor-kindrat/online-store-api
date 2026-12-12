import { Inject, Injectable } from '@nestjs/common';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';
import { DeliveryMethodUnavailableError } from '../../domain/errors/delivery-method-unavailable.error.js';
import {
  DELIVERY_METHOD_REPOSITORY,
  type DeliveryMethodRepository,
} from '../ports/delivery-method.repository.port.js';

@Injectable()
export class DeliveryFeeResolver {
  constructor(
    @Inject(DELIVERY_METHOD_REPOSITORY)
    private readonly methods: DeliveryMethodRepository,
  ) {}

  async feeFor(code: DeliveryMethodCode): Promise<number> {
    const method = await this.methods.findByCode(code);
    if (!method) {
      throw new DeliveryMethodUnavailableError();
    }
    return method.feeMinor;
  }
}
