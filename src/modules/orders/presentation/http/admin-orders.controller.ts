import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Roles } from '../../../identity/public/index.js';
import { AdminOrderListResponse } from '../../application/results/order-list-response.js';
import { OrderView } from '../../application/results/order-view.js';
import { ChangeOrderStatusUseCase } from '../../application/use-cases/change-order-status.use-case.js';
import { ListAllOrdersUseCase } from '../../application/use-cases/list-all-orders.use-case.js';
import { AdminOrdersQueryDto } from './dto/admin-orders-query.dto.js';
import { ChangeOrderStatusRequestDto } from './dto/change-order-status.request.dto.js';

@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(
    private readonly listAllOrders: ListAllOrdersUseCase,
    private readonly changeOrderStatus: ChangeOrderStatusUseCase,
  ) {}

  @Get()
  list(@Query() query: AdminOrdersQueryDto): Promise<AdminOrderListResponse> {
    return this.listAllOrders.execute({
      page: query.page,
      limit: query.limit,
      ...(query.status ? { status: query.status } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {}),
    });
  }

  @Patch(':id/status')
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeOrderStatusRequestDto,
  ): Promise<OrderView> {
    return this.changeOrderStatus.execute({ orderId: id, status: dto.status });
  }
}
