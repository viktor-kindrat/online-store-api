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
  'idempotency_keys',
  'promotion_redemptions',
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
  'customer_profiles',
  'user_accounts',
];

const ADDRESS = { city: 'Lviv', street: 'Main', postalCode: '79000' };
const LAMP_PRICE = 240_000;

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

describe('Store operations (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let alice: { id: string; token: string };
  let bob: { id: string; token: string };
  let categoryId: string;
  let lampId: string;

  const auth = (token: string): string => `Bearer ${token}`;
  const server = (): App => app.getHttpServer() as App;

  async function customer(email: string): Promise<{ id: string; token: string }> {
    const id = await registerVerifiedCustomer(app, email, 'customer123');
    const token = await app
      .get<TokenService>(TOKEN_SERVICE)
      .issueAccessToken({ sub: id, role: 'CUSTOMER' });
    return { id, token };
  }

  async function fillCart(token: string, productId: string): Promise<void> {
    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(token))
      .send({ productId, quantity: 1 })
      .expect(201);
  }

  function checkout(token: string): request.Test {
    return request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(token))
      .send({ deliveryMethod: 'PICKUP', shippingAddress: ADDRESS });
  }

  async function adminGet<T>(path: string, query: Record<string, string> = {}): Promise<T> {
    const response = await request(server())
      .get(path)
      .query(query)
      .set('Authorization', auth(adminToken))
      .expect(200);
    return response.body as T;
  }

  async function createProduct(name: string, stock: number): Promise<string> {
    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({ categoryId, name, description: `<p>${name}</p>`, priceMinor: LAMP_PRICE })
      .expect(201);
    const productId = (product.body as { id: string }).id;
    await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: stock })
      .expect(204);
    return productId;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    await app
      .get(DataSource)
      .query(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
    await app
      .get(DataSource)
      .query(`UPDATE delivery_methods SET "feeMinor" = 5000 WHERE code = 'COURIER'`);

    adminToken = await app
      .get<TokenService>(TOKEN_SERVICE)
      .issueAccessToken({ sub: randomUUID(), role: 'ADMIN' });
    alice = await customer('alice@example.com');
    bob = await customer('bob@example.com');

    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(adminToken))
      .send({ name: 'Lighting', slug: 'lighting' })
      .expect(201);
    categoryId = (category.body as { id: string }).id;
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .query(`UPDATE delivery_methods SET "feeMinor" = 5000 WHERE code = 'COURIER'`);
    await app.close();
  });

  it('shows a product the admin just created in the public catalog', async () => {
    lampId = await createProduct('Brass desk lamp', 1);

    const catalog = await request(server())
      .get('/api/v1/products')
      .query({ search: 'brass' })
      .expect(200);
    expect((catalog.body as Page<{ id: string }>).items.map((item) => item.id)).toEqual([
      lampId,
    ]);

    const detail = await request(server()).get(`/api/v1/products/${lampId}`).expect(200);
    expect(detail.body).toMatchObject({
      name: 'Brass desk lamp',
      priceMinor: LAMP_PRICE,
      description: '<p>Brass desk lamp</p>',
    });
  });

  it('sells the last unit to only one of two simultaneous buyers', async () => {
    await fillCart(alice.token, lampId);
    await fillCart(bob.token, lampId);

    const [first, second] = await Promise.all([checkout(alice.token), checkout(bob.token)]);

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([201, 409]);
    const loser = first.status === 201 ? second : first;
    expect(loser.body).toMatchObject({ code: 'INSUFFICIENT_STOCK' });
    const [balance] = await adminGet<Array<{ onHand: number; reserved: number }>>(
      '/api/v1/admin/inventory',
      { productId: lampId },
    );
    expect(balance).toMatchObject({ onHand: 1, reserved: 1 });
  });

  it('pays an order exactly once when the provider delivers the webhook twice at once', async () => {
    const orders = await request(server())
      .get('/api/v1/orders')
      .set('Authorization', auth(alice.token))
      .expect(200);
    const winnerToken = (orders.body as Page<unknown>).total === 1 ? alice.token : bob.token;
    const winnerEmail = winnerToken === alice.token ? 'alice@example.com' : 'bob@example.com';
    const own = await request(server())
      .get('/api/v1/orders')
      .set('Authorization', auth(winnerToken))
      .expect(200);
    const orderId = (own.body as Page<{ id: string }>).items[0]?.id ?? '';
    const payment = await request(server())
      .post(`/api/v1/orders/${orderId}/payments`)
      .set('Authorization', auth(winnerToken))
      .expect(201);
    const { providerReference } = payment.body as { providerReference: string };
    const deliver = (): request.Test =>
      request(server())
        .post('/api/v1/webhooks/payments/mock')
        .send({ providerReference, outcome: 'SUCCEEDED' });

    const responses = await Promise.all([deliver(), deliver()]);

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    const [balance] = await adminGet<Array<{ onHand: number; reserved: number }>>(
      '/api/v1/admin/inventory',
      { productId: lampId },
    );
    expect(balance).toMatchObject({ onHand: 0, reserved: 0 });
    expect(mailbox(app).filter({ to: winnerEmail, mail: OrderPaidMail })).toHaveLength(1);
  });

  it('pages and filters orders for customers and admins', async () => {
    const paid = await adminGet<Page<{ status: string; customerId: string }>>(
      '/api/v1/admin/orders',
      { status: 'PAID', page: '1', limit: '10' },
    );
    expect(paid.total).toBe(1);
    const buyerId = paid.items[0]?.customerId ?? '';

    const byCustomer = await adminGet<Page<unknown>>('/api/v1/admin/orders', {
      customerId: buyerId,
    });
    expect(byCustomer.total).toBe(1);

    const pending = await adminGet<Page<unknown>>('/api/v1/admin/orders', {
      status: 'PENDING_PAYMENT',
    });
    expect(pending.total).toBe(0);

    await request(server())
      .get('/api/v1/admin/orders')
      .query({ status: 'LOST' })
      .set('Authorization', auth(adminToken))
      .expect(400);
  });

  it('lists and searches customers for the admin', async () => {
    const all = await adminGet<Page<{ email: string }>>('/api/v1/admin/customers');
    expect(all.items.map((item) => item.email).sort()).toEqual([
      'alice@example.com',
      'bob@example.com',
    ]);

    const found = await adminGet<Page<{ email: string; registeredAt: string }>>(
      '/api/v1/admin/customers',
      { search: 'ali', limit: '1' },
    );
    expect(found).toMatchObject({ total: 1, limit: 1, totalPages: 1 });
    expect(found.items[0]?.email).toBe('alice@example.com');
    expect(Number.isNaN(Date.parse(found.items[0]?.registeredAt ?? ''))).toBe(false);
  });

  it('charges the delivery fee the admin sets at checkout', async () => {
    await request(server())
      .patch('/api/v1/admin/delivery-methods/COURIER')
      .set('Authorization', auth(adminToken))
      .send({ feeMinor: 9_900 })
      .expect(200);
    const methods = await request(server()).get('/api/v1/delivery-methods').expect(200);
    expect(methods.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'COURIER', feeMinor: 9_900 })]),
    );

    const cushionId = await createProduct('Linen cushion', 3);
    await fillCart(alice.token, cushionId);
    const quote = await request(server())
      .post('/api/v1/checkout/quote')
      .set('Authorization', auth(alice.token))
      .send({ deliveryMethod: 'COURIER' })
      .expect(200);

    expect(quote.body).toMatchObject({
      deliveryFeeMinor: 9_900,
      totalMinor: LAMP_PRICE + 9_900,
    });

    await request(server())
      .patch('/api/v1/admin/delivery-methods/COURIER')
      .set('Authorization', auth(adminToken))
      .send({ feeMinor: -1 })
      .expect(400);
  });

  it('limits sales reports to the requested period', async () => {
    const today = await adminGet<Array<{ revenueMinor: number }>>(
      '/api/v1/admin/reports/sales-by-category',
    );
    expect(today.map((row) => row.revenueMinor)).toEqual([LAMP_PRICE]);

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const later = await adminGet<unknown[]>('/api/v1/admin/reports/sales-by-category', {
      from: nextYear.toISOString(),
    });
    expect(later).toEqual([]);
  });
});
