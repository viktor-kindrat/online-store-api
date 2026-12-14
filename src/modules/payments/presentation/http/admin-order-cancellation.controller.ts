import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import { Roles } from '../../../identity/public/index.js';
import { IdempotencyInterceptor } from '../../../../shared/idempotency/idempotency.interceptor.js';
import { OrderCancellationView } from '../../application/results/payment-views.js';
import { CancelOrderUseCase } from '../../application/use-cases/cancel-order.use-case.js';

@Roles('ADMIN')
@Controller('admin/orders/:orderId/cancellation')
export class AdminOrderCancellationController {
  constructor(private readonly cancelOrder: CancelOrderUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(IdempotencyInterceptor)
  cancel(
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ): Promise<OrderCancellationView> {
    return this.cancelOrder.executeAsAdmin(orderId);
  }
}
