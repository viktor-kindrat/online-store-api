import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../../../shared/presentation/pagination-query.dto.js';
import { ORDER_STATUSES, type OrderStatus } from '../../../domain/order-status.js';

export class AdminOrdersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn([...ORDER_STATUSES])
  status?: OrderStatus;

  @IsOptional()
  @IsUUID()
  customerId?: string;
}
