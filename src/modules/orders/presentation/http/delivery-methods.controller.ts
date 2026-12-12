import { Controller, Get } from '@nestjs/common';
import { Public } from '../../../identity/public/index.js';
import { DeliveryMethodView } from '../../application/results/delivery-method-view.js';
import { ListDeliveryMethodsUseCase } from '../../application/use-cases/list-delivery-methods.use-case.js';

@Controller('delivery-methods')
export class DeliveryMethodsController {
  constructor(private readonly listDeliveryMethods: ListDeliveryMethodsUseCase) {}

  @Public()
  @Get()
  list(): Promise<DeliveryMethodView[]> {
    return this.listDeliveryMethods.execute();
  }
}
