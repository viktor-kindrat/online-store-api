import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartModule } from '../cart/cart.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PromotionsModule } from '../promotions/promotions.module.js';
import { IdempotencyModule } from '../../shared/idempotency/idempotency.module.js';
import { ORDER_NUMBER_GENERATOR } from './application/ports/order-number.generator.port.js';
import { DELIVERY_METHOD_REPOSITORY } from './application/ports/delivery-method.repository.port.js';
import { ORDER_REPOSITORY } from './application/ports/order.repository.port.js';
import { DeliveryFeeResolver } from './application/services/delivery-fee.resolver.js';
import { OrdersPaymentFacade } from './application/services/orders-payment.facade.js';
import { OrderMediaUrlNormalizer } from './application/services/order-media-url.normalizer.js';
import { OrderStatusNotificationService } from './application/services/order-status-notification.service.js';
import { ChangeOrderStatusUseCase } from './application/use-cases/change-order-status.use-case.js';
import { ExpireReservationsUseCase } from './application/use-cases/expire-reservations.use-case.js';
import { GetOrderUseCase } from './application/use-cases/get-order.use-case.js';
import { ListAllOrdersUseCase } from './application/use-cases/list-all-orders.use-case.js';
import { ListDeliveryMethodsUseCase } from './application/use-cases/list-delivery-methods.use-case.js';
import { ListOrdersUseCase } from './application/use-cases/list-orders.use-case.js';
import { PlaceOrderUseCase } from './application/use-cases/place-order.use-case.js';
import { QuoteCheckoutUseCase } from './application/use-cases/quote-checkout.use-case.js';
import { UpdateDeliveryMethodUseCase } from './application/use-cases/update-delivery-method.use-case.js';
import { DeliveryMethodOrmEntity } from './infrastructure/persistence/delivery-method.orm-entity.js';
import { OrderItemOrmEntity } from './infrastructure/persistence/order-item.orm-entity.js';
import { OrderOrmEntity } from './infrastructure/persistence/order.orm-entity.js';
import { PostgresOrderNumberGenerator } from './infrastructure/persistence/postgres-order-number.generator.js';
import { TypeOrmDeliveryMethodRepository } from './infrastructure/persistence/typeorm-delivery-method.repository.js';
import { TypeOrmOrderRepository } from './infrastructure/persistence/typeorm-order.repository.js';
import { ReservationExpiryScheduler } from './infrastructure/reservation-expiry.scheduler.js';
import { ORDERS_PORT } from './public/orders.port.js';
import { AdminDeliveryMethodsController } from './presentation/http/admin-delivery-methods.controller.js';
import { AdminOrdersController } from './presentation/http/admin-orders.controller.js';
import { CheckoutController } from './presentation/http/checkout.controller.js';
import { DeliveryMethodsController } from './presentation/http/delivery-methods.controller.js';
import { OrdersController } from './presentation/http/orders.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderOrmEntity,
      OrderItemOrmEntity,
      DeliveryMethodOrmEntity,
    ]),
    CatalogModule,
    CartModule,
    InventoryModule,
    PromotionsModule,
    IdempotencyModule,
    IdentityModule,
    NotificationsModule,
  ],
  controllers: [
    OrdersController,
    CheckoutController,
    DeliveryMethodsController,
    AdminOrdersController,
    AdminDeliveryMethodsController,
  ],
  providers: [
    PlaceOrderUseCase,
    QuoteCheckoutUseCase,
    GetOrderUseCase,
    ListOrdersUseCase,
    ChangeOrderStatusUseCase,
    ListAllOrdersUseCase,
    ExpireReservationsUseCase,
    ReservationExpiryScheduler,
    OrdersPaymentFacade,
    OrderStatusNotificationService,
    OrderMediaUrlNormalizer,
    DeliveryFeeResolver,
    ListDeliveryMethodsUseCase,
    UpdateDeliveryMethodUseCase,
    { provide: ORDER_REPOSITORY, useClass: TypeOrmOrderRepository },
    {
      provide: DELIVERY_METHOD_REPOSITORY,
      useClass: TypeOrmDeliveryMethodRepository,
    },
    {
      provide: ORDER_NUMBER_GENERATOR,
      useClass: PostgresOrderNumberGenerator,
    },
    { provide: ORDERS_PORT, useExisting: OrdersPaymentFacade },
  ],
  exports: [ORDERS_PORT],
})
export class OrdersModule {}
