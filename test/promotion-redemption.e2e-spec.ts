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
  'promotion_redemptions',
  'promotions',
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
const PROMO_CODE = 'ONE-SHOT';
const PRICE_MINOR = 20000;

describe('Promotion usage limit (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let firstBuyer: string;
  let secondBuyer: string;
  let productId: string;

  const auth = (token: string): string => `Bearer ${token}`;
  const server = (): App => app.getHttpServer() as App;

  async function fillCart(token: string): Promise<void> {
    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(token))
      .send({ productId, quantity: 1 })
      .expect(201);
  }

  function checkoutWithPromo(token: string): request.Test {
    return request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(token))
      .send({
        deliveryMethod: 'PICKUP',
        shippingAddress: ADDRESS,
        promoCode: PROMO_CODE,
      });
  }

  async function reservedStock(): Promise<number | undefined> {
    const inventory = await request(server())
      .get('/api/v1/admin/inventory')
      .query({ productId })
      .set('Authorization', auth(adminToken))
      .expect(200);
    return (inventory.body as Array<{ reserved: number }>)[0]?.reserved;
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

    const tokens = app.get<TokenService>(TOKEN_SERVICE);
    adminToken = await tokens.issueAccessToken({ sub: randomUUID(), role: 'ADMIN' });
    const issueFor = async (email: string): Promise<string> =>
      tokens.issueAccessToken({
        sub: await registerVerifiedCustomer(app, email, 'customer123'),
        role: 'CUSTOMER',
      });
    firstBuyer = await issueFor('promo-first@example.com');
    secondBuyer = await issueFor('promo-second@example.com');

    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(adminToken))
      .send({ name: 'Scarves', slug: 'scarves' })
      .expect(201);
    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId: (category.body as { id: string }).id,
        name: 'Scarf',
        description: 'Scarf',
        priceMinor: PRICE_MINOR,
      })
      .expect(201);
    productId = (product.body as { id: string }).id;
    await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: 10 })
      .expect(204);
    await request(server())
      .post('/api/v1/admin/promotions')
      .set('Authorization', auth(adminToken))
      .send({
        code: PROMO_CODE,
        discountType: 'PERCENTAGE',
        value: 10,
        minOrderMinor: 0,
        expiresAt: '2030-01-01T00:00:00.000Z',
        usageLimit: 1,
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('lets only one of two simultaneous checkouts use a single-use code and frees it on cancellation', async () => {
    await fillCart(firstBuyer);
    await fillCart(secondBuyer);

    const [first, second] = await Promise.all([
      checkoutWithPromo(firstBuyer),
      checkoutWithPromo(secondBuyer),
    ]);
    const statuses = [first.status, second.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = first.status === 201 ? first : second;
    const loser = first.status === 201 ? second : first;
    const loserToken = first.status === 201 ? secondBuyer : firstBuyer;
    const winnerToken = first.status === 201 ? firstBuyer : secondBuyer;
    expect(loser.body).toMatchObject({ code: 'PROMOTION_USAGE_EXHAUSTED' });
    expect(winner.body).toMatchObject({ discountMinor: PRICE_MINOR / 10 });
    expect(await reservedStock()).toBe(1);

    await request(server())
      .post(`/api/v1/orders/${(winner.body as { id: string }).id}/cancellation`)
      .set('Authorization', auth(winnerToken))
      .expect(200);

    const retry = await checkoutWithPromo(loserToken).expect(201);
    expect(retry.body).toMatchObject({ discountMinor: PRICE_MINOR / 10 });
  });
});
