import { Body, Controller, Get, Param, ParseEnumPipe, Patch } from '@nestjs/common';
import { Roles } from '../../../identity/public/index.js';
import { DeliveryMethodView } from '../../application/results/delivery-method-view.js';
import { ListDeliveryMethodsUseCase } from '../../application/use-cases/list-delivery-methods.use-case.js';
import { UpdateDeliveryMethodUseCase } from '../../application/use-cases/update-delivery-method.use-case.js';
import {
  DELIVERY_METHOD_CODES,
  type DeliveryMethodCode,
} from '../../domain/delivery-method.js';
import { UpdateDeliveryMethodRequestDto } from './dto/update-delivery-method.request.dto.js';

const DELIVERY_METHOD_CODE_ENUM = Object.fromEntries(
  DELIVERY_METHOD_CODES.map((code) => [code, code]),
);

@Roles('ADMIN')
@Controller('admin/delivery-methods')
export class AdminDeliveryMethodsController {
  constructor(
    private readonly listDeliveryMethods: ListDeliveryMethodsUseCase,
    private readonly updateDeliveryMethod: UpdateDeliveryMethodUseCase,
  ) {}

  @Get()
  list(): Promise<DeliveryMethodView[]> {
    return this.listDeliveryMethods.execute();
  }

  @Patch(':code')
  update(
    @Param('code', new ParseEnumPipe(DELIVERY_METHOD_CODE_ENUM))
    code: DeliveryMethodCode,
    @Body() dto: UpdateDeliveryMethodRequestDto,
  ): Promise<DeliveryMethodView> {
    return this.updateDeliveryMethod.execute({
      code,
      name: dto.name,
      feeMinor: dto.feeMinor,
    });
  }
}
