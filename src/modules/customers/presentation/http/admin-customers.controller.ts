import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { Roles } from '../../../identity/public/index.js';
import { CustomerDetailsView } from '../../application/results/customer-views.js';
import { GetCustomerDetailsUseCase } from '../../application/use-cases/get-customer-details.use-case.js';

@Roles('ADMIN')
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(private readonly getCustomerDetails: GetCustomerDetailsUseCase) {}

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerDetailsView> {
    return this.getCustomerDetails.execute(id);
  }
}
