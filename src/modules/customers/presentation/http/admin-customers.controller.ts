import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Roles } from '../../../identity/public/index.js';
import {
  CustomerDetailsView,
  CustomerListResponse,
} from '../../application/results/customer-views.js';
import { GetCustomerDetailsUseCase } from '../../application/use-cases/get-customer-details.use-case.js';
import { ListCustomersUseCase } from '../../application/use-cases/list-customers.use-case.js';
import { CustomerQueryDto } from './dto/customer-query.dto.js';

@Roles('ADMIN')
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(
    private readonly listCustomers: ListCustomersUseCase,
    private readonly getCustomerDetails: GetCustomerDetailsUseCase,
  ) {}

  @Get()
  list(@Query() query: CustomerQueryDto): Promise<CustomerListResponse> {
    return this.listCustomers.execute({
      page: query.page,
      limit: query.limit,
      ...(query.search?.trim() ? { search: query.search.trim() } : {}),
    });
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerDetailsView> {
    return this.getCustomerDetails.execute(id);
  }
}
