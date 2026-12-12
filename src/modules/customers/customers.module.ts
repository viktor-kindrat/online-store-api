import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IdentityModule } from '../identity/identity.module.js';
import { CUSTOMER_ADDRESS_REPOSITORY } from './application/ports/customer-address.repository.port.js';
import { CUSTOMER_PROFILE_REPOSITORY } from './application/ports/customer-profile.repository.port.js';
import { GetCustomerDetailsUseCase } from './application/use-cases/get-customer-details.use-case.js';
import { ListCustomersUseCase } from './application/use-cases/list-customers.use-case.js';
import { AddMyAddressUseCase } from './application/use-cases/add-my-address.use-case.js';
import { GetMyProfileUseCase } from './application/use-cases/get-my-profile.use-case.js';
import { ListMyAddressesUseCase } from './application/use-cases/list-my-addresses.use-case.js';
import { RemoveMyAddressUseCase } from './application/use-cases/remove-my-address.use-case.js';
import { UpdateMyAddressUseCase } from './application/use-cases/update-my-address.use-case.js';
import { UpdateMyProfileUseCase } from './application/use-cases/update-my-profile.use-case.js';
import { CustomerAddressOrmEntity } from './infrastructure/persistence/customer-address.orm-entity.js';
import { CustomerProfileOrmEntity } from './infrastructure/persistence/customer-profile.orm-entity.js';
import { TypeOrmCustomerAddressRepository } from './infrastructure/persistence/typeorm-customer-address.repository.js';
import { TypeOrmCustomerProfileRepository } from './infrastructure/persistence/typeorm-customer-profile.repository.js';
import { AdminCustomersController } from './presentation/http/admin-customers.controller.js';
import { AddressesController } from './presentation/http/addresses.controller.js';
import { CustomersController } from './presentation/http/customers.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CustomerProfileOrmEntity,
      CustomerAddressOrmEntity,
    ]),
    IdentityModule,
  ],
  controllers: [
    CustomersController,
    AddressesController,
    AdminCustomersController,
  ],
  providers: [
    GetMyProfileUseCase,
    UpdateMyProfileUseCase,
    ListMyAddressesUseCase,
    AddMyAddressUseCase,
    UpdateMyAddressUseCase,
    RemoveMyAddressUseCase,
    GetCustomerDetailsUseCase,
    ListCustomersUseCase,
    {
      provide: CUSTOMER_PROFILE_REPOSITORY,
      useClass: TypeOrmCustomerProfileRepository,
    },
    {
      provide: CUSTOMER_ADDRESS_REPOSITORY,
      useClass: TypeOrmCustomerAddressRepository,
    },
  ],
})
export class CustomersModule {}
