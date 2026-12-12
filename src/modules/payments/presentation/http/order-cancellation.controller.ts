import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../../../identity/public/index.js';
import { IdempotencyInterceptor } from '../../../../shared/idempotency/idempotency.interceptor.js';
import { OrderCancellationView } from '../../application/results/payment-views.js';
import { CancelOrderUseCase } from '../../application/use-cases/cancel-order.use-case.js';

@Controller('orders/:orderId/cancellation')
export class OrderCancellationController {
  constructor(private readonly cancelOrder: CancelOrderUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(IdempotencyInterceptor)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ): Promise<OrderCancellationView> {
    return this.cancelOrder.execute({ orderId, customerId: user.id });
  }
}
