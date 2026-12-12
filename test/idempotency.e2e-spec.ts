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
import { registerVerifiedCustomer } from './support/email-verification.js';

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
  'user_accounts',
];

const ADDRESS = { city: 'Lviv', street: 'Main', postalCode: '79000' };
const ORDER = { deliveryMethod: 'PICKUP', shippingAddress: ADDRESS };

describe('Idempotent order placement (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
  let customerToken: string;
  let productId: string;

  const auth = (token: string): string => `Bearer ${token}`;
  const server = (): App => app.getHttpServer() as App;

  const fillCart = async (): Promise<void> => {
    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId, quantity: 1 })
      .expect(201);
  };

  const placeOrder = (key: string, body: object = ORDER): request.Test =>
    request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(customerToken))
      .set('Idempotency-Key', key)
      .send(body);

  const orderCount = async (): Promise<number> => {
    const rows = (await dataSource.query(
      'SELECT COUNT(*)::int AS count FROM orders',
    )) as Array<{ count: number }>;
    return rows[0]?.count ?? 0;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);
    await dataSource.query(
      `TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`,
    );

    const tokens = app.get<TokenService>(TOKEN_SERVICE);
    adminToken = await tokens.issueAccessToken({ sub: randomUUID(), role: 'ADMIN' });
    customerToken = await tokens.issueAccessToken({
      sub: await registerVerifiedCustomer(app, 'idem-buyer@example.com', 'customer123'),
      role: 'CUSTOMER',
    });

    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(adminToken))
      .send({ name: 'Gloves', slug: 'gloves' })
      .expect(201);
    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId: (category.body as { id: string }).id,
        name: 'Gloves',
        description: 'Gloves',
        priceMinor: 15000,
      })
      .expect(201);
    productId = (product.body as { id: string }).id;
    await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: 20 })
      .expect(204);
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a single order when the same attempt is sent twice at once', async () => {
    await fillCart();
    const key = randomUUID();

    const responses = await Promise.all([placeOrder(key), placeOrder(key)]);

    const created = responses.filter((response) => response.status === 201);
    const ids = new Set(created.map((response) => (response.body as { id: string }).id));
    expect(ids.size).toBe(1);
    for (const response of responses.filter((r) => r.status !== 201)) {
      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'IDEMPOTENCY_REQUEST_IN_PROGRESS' });
    }
    expect(await orderCount()).toBe(1);

    const replay = await placeOrder(key).expect(201);
    expect((replay.body as { id: string }).id).toBe([...ids][0]);
    expect(await orderCount()).toBe(1);
  });

  it('rejects reusing a key for a different request', async () => {
    await fillCart();
    const key = randomUUID();
    await placeOrder(key).expect(201);

    const reused = await placeOrder(key, {
      ...ORDER,
      shippingAddress: { ...ADDRESS, street: 'Other' },
    }).expect(409);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
  });

  it('frees the key when the request fails so the same attempt can be retried', async () => {
    const key = randomUUID();
    const failed = await placeOrder(key).expect(422);
    expect(failed.body).toMatchObject({ code: 'EMPTY_CART' });

    await fillCart();
    await placeOrder(key).expect(201);
  });
});
