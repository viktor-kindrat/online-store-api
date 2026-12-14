import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import {
  TOKEN_SERVICE,
  type TokenService,
} from '../src/modules/identity/application/ports/token-service.port.js';
import { OrderPaidMail } from '../src/modules/notifications/infrastructure/mails/order-paid.mail.js';
import { mailbox, registerVerifiedCustomer } from './support/email-verification.js';

type App = Parameters<typeof request>[0];

const TABLES = [
  'payment_attempts',
  'payments',
  'order_items',
  'orders',
  'stock_reservations',
  'stock_balances',
  'cart_items',
  'carts',
  'products',
  'categories',
  'user_accounts',
];

const STOCK = 5;
const ADDRESS = { city: 'Lviv', street: 'Main', postalCode: '79000' };

interface Balance {
  productId: string;
  onHand: number;
  reserved: number;
}

describe('Order cancellation (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let customerToken: string;
  let productId: string;

  const auth = (token: string): string => `Bearer ${token}`;
  const server = (): App => app.getHttpServer() as App;

  async function placeOrder(quantity: number): Promise<string> {
    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId, quantity })
      .expect(201);
    const order = await request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(customerToken))
      .send({ deliveryMethod: 'PICKUP', shippingAddress: ADDRESS })
      .expect(201);
    return (order.body as { id: string }).id;
  }

  async function pay(orderId: string): Promise<string> {
    const payment = await request(server())
      .post(`/api/v1/orders/${orderId}/payments`)
      .set('Authorization', auth(customerToken))
      .expect(201);
    const { providerReference } = payment.body as { providerReference: string };
    await request(server())
      .post('/api/v1/webhooks/payments/mock')
      .send({ providerReference, outcome: 'SUCCEEDED' })
      .expect(200);
    return providerReference;
  }

  async function balance(): Promise<Balance | undefined> {
    const inventory = await request(server())
      .get('/api/v1/admin/inventory')
      .set('Authorization', auth(adminToken))
      .expect(200);
    return (inventory.body as Balance[]).find(
      (row) => row.productId === productId,
    );
  }

  async function paymentStatus(orderId: string): Promise<string | undefined> {
    const payments = await request(server())
      .get(`/api/v1/orders/${orderId}/payments`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    return (payments.body as Array<{ status: string }>)[0]?.status;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    const dataSource = app.get(DataSource);
    await dataSource.query(
      `TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`,
    );

    const tokens = app.get<TokenService>(TOKEN_SERVICE);
    adminToken = await tokens.issueAccessToken({
      sub: randomUUID(),
      role: 'ADMIN',
    });
    const customerId = await registerVerifiedCustomer(
      app,
      'cancel-buyer@example.com',
      'customer123',
    );
    customerToken = await tokens.issueAccessToken({
      sub: customerId,
      role: 'CUSTOMER',
    });

    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(adminToken))
      .send({ name: 'Hats', slug: 'hats' })
      .expect(201);
    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId: (category.body as { id: string }).id,
        name: 'Hat',
        description: 'Hat',
        priceMinor: 10000,
      })
      .expect(201);
    productId = (product.body as { id: string }).id;
    await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: STOCK })
      .expect(204);
  });

  afterAll(async () => {
    await app.close();
  });

  it('refuses to set stock on hand below what open orders reserved', async () => {
    const orderId = await placeOrder(3);

    const refused = await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: 2 })
      .expect(409);
    expect(refused.body).toMatchObject({ code: 'STOCK_BELOW_RESERVED' });
    expect(await balance()).toMatchObject({ onHand: STOCK, reserved: 3 });

    await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(200);
  });

  it('cancels an unpaid order and releases its reservation', async () => {
    const orderId = await placeOrder(2);

    const response = await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(200);

    expect(response.body).toEqual({
      orderId,
      status: 'CANCELLED',
      refundedMinor: 0,
    });
    expect(await balance()).toMatchObject({ onHand: STOCK, reserved: 0 });
  });

  it('refunds a paid order and puts its stock back on hand', async () => {
    const orderId = await placeOrder(2);
    await pay(orderId);
    expect(await balance()).toMatchObject({ onHand: STOCK - 2, reserved: 0 });
    const receipt = mailbox(app).assertSent({
      to: 'cancel-buyer@example.com',
      mail: OrderPaidMail,
    });
    expect(receipt.subject).toMatch(/^Замовлення MH-\d{6} оплачено/);

    const response = await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(200);

    expect(response.body).toEqual({
      orderId,
      status: 'CANCELLED',
      refundedMinor: 20000,
    });
    expect(await paymentStatus(orderId)).toBe('REFUNDED');
    expect(await balance()).toMatchObject({ onHand: STOCK, reserved: 0 });

    const order = await request(server())
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    expect(order.body).toMatchObject({ status: 'CANCELLED', cancellable: false });
  });

  it('refunds and restocks a paid order only once when two cancellations race', async () => {
    const orderId = await placeOrder(2);
    await pay(orderId);

    const responses = await Promise.all(
      [1, 2].map(() =>
        request(server())
          .post(`/api/v1/orders/${orderId}/cancellation`)
          .set('Authorization', auth(customerToken)),
      ),
    );

    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
    expect(await paymentStatus(orderId)).toBe('REFUNDED');
    expect(await balance()).toMatchObject({ onHand: STOCK, reserved: 0 });
  });

  it('refuses to cancel an order that has already shipped', async () => {
    const orderId = await placeOrder(1);
    await pay(orderId);
    for (const status of ['PROCESSING', 'SHIPPED']) {
      await request(server())
        .patch(`/api/v1/admin/orders/${orderId}/status`)
        .set('Authorization', auth(adminToken))
        .send({ status })
        .expect(200);
    }

    const response = await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(409);

    expect((response.body as { code: string }).code).toBe(
      'ORDER_NOT_CANCELLABLE',
    );
    expect(await paymentStatus(orderId)).toBe('SUCCEEDED');
  });

  it('does not let an admin cancel a paid order without a refund', async () => {
    const orderId = await placeOrder(1);
    await pay(orderId);

    await request(server())
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', auth(adminToken))
      .send({ status: 'CANCELLED' })
      .expect(409);
  });

  it('lets an admin cancel a paid order with a refund', async () => {
    const orderId = await placeOrder(2);
    await pay(orderId);
    const paid = await balance();

    const response = await request(server())
      .post(`/api/v1/admin/orders/${orderId}/cancellation`)
      .set('Authorization', auth(adminToken))
      .expect(200);

    expect(response.body).toEqual({
      orderId,
      status: 'CANCELLED',
      refundedMinor: 20000,
    });
    expect(await paymentStatus(orderId)).toBe('REFUNDED');
    expect(await balance()).toMatchObject({
      onHand: (paid?.onHand ?? 0) + 2,
      reserved: 0,
    });
  });

  it('lets an admin cancel an order that is being processed', async () => {
    const orderId = await placeOrder(1);
    await pay(orderId);
    await request(server())
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', auth(adminToken))
      .send({ status: 'PROCESSING' })
      .expect(200);

    await request(server())
      .post(`/api/v1/admin/orders/${orderId}/cancellation`)
      .set('Authorization', auth(adminToken))
      .expect(200);

    expect(await paymentStatus(orderId)).toBe('REFUNDED');
  });

  it('keeps the admin cancellation away from customers', async () => {
    const orderId = await placeOrder(1);

    await request(server())
      .post(`/api/v1/admin/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(403);

    await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(200);
  });

  it('refunds a payment that is confirmed after the order was cancelled', async () => {
    const orderId = await placeOrder(1);
    const payment = await request(server())
      .post(`/api/v1/orders/${orderId}/payments`)
      .set('Authorization', auth(customerToken))
      .expect(201);
    const { providerReference } = payment.body as { providerReference: string };

    await request(server())
      .post(`/api/v1/orders/${orderId}/cancellation`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    await request(server())
      .post('/api/v1/webhooks/payments/mock')
      .send({ providerReference, outcome: 'SUCCEEDED' })
      .expect(200);

    expect(await paymentStatus(orderId)).toBe('REFUNDED');
    const order = await request(server())
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    expect((order.body as { status: string }).status).toBe('CANCELLED');
  });
});
