import { Inject, Injectable } from '@nestjs/common';
import {
  DELIVERY_METHOD_REPOSITORY,
  type DeliveryMethodRepository,
} from '../ports/delivery-method.repository.port.js';
import {
  toDeliveryMethodView,
  type DeliveryMethodView,
} from '../results/delivery-method-view.js';

@Injectable()
export class ListDeliveryMethodsUseCase {
  constructor(
    @Inject(DELIVERY_METHOD_REPOSITORY)
    private readonly methods: DeliveryMethodRepository,
  ) {}

  async execute(): Promise<DeliveryMethodView[]> {
    const methods = await this.methods.listAll();
    return methods.map(toDeliveryMethodView);
  }
}
