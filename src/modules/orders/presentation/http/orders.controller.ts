import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import {
  CurrentUser,
  RequireVerifiedEmail,
  type AuthenticatedUser,
} from '../../../identity/public/index.js';
import { IdempotencyInterceptor } from '../../../../shared/idempotency/idempotency.interceptor.js';
import { PaginationQueryDto } from '../../../../shared/presentation/pagination-query.dto.js';
import { OrderListResponse } from '../../application/results/order-list-views.js';
import { OrderView } from '../../application/results/order-view.js';
import { GetOrderUseCase } from '../../application/use-cases/get-order.use-case.js';
import { ListOrdersUseCase } from '../../application/use-cases/list-orders.use-case.js';
import { PlaceOrderUseCase } from '../../application/use-cases/place-order.use-case.js';
import { PlaceOrderRequestDto } from './dto/place-order.request.dto.js';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly placeOrder: PlaceOrderUseCase,
    private readonly listOrders: ListOrdersUseCase,
    private readonly getOrder: GetOrderUseCase,
  ) {}

  @Post()
  @RequireVerifiedEmail()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(IdempotencyInterceptor)
  place(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PlaceOrderRequestDto,
  ): Promise<OrderView> {
    return this.placeOrder.execute({
      customerId: user.id,
      deliveryMethod: dto.deliveryMethod,
      shippingAddress: dto.shippingAddress,
      ...(dto.promoCode !== undefined ? { promoCode: dto.promoCode } : {}),
    });
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
  ): Promise<OrderListResponse> {
    return this.listOrders.execute({
      customerId: user.id,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrderView> {
    return this.getOrder.execute({ customerId: user.id, orderId: id });
  }
}
