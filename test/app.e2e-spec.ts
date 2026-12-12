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

const TABLES = [
  'payment_attempts',
  'payments',
  'order_items',
  'orders',
  'stock_reservations',
  'stock_balances',
  'cart_items',
  'carts',
  'promotion_redemptions',
  'promotions',
  'products',
  'categories',
  'refresh_sessions',
  'user_accounts',
];

describe('Online store purchase flow (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let customerToken: string;
  let categoryId: string;
  let productId: string;
  let orderId: string;
  let providerReference: string;

  const auth = (token: string): string => `Bearer ${token}`;
  const server = (): App => app.getHttpServer() as App;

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
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a customer with a verified email', async () => {
    const customerId = await registerVerifiedCustomer(
      app,
      'buyer@example.com',
      'customer123',
    );
    const tokens = app.get<TokenService>(TOKEN_SERVICE);
    customerToken = await tokens.issueAccessToken({
      sub: customerId,
      role: 'CUSTOMER',
    });
  });

  it('rejects a customer on an admin route', async () => {
    await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(customerToken))
      .send({ name: 'X', slug: 'x' })
      .expect(403);
  });

  it('rejects an unauthenticated cart request', async () => {
    await request(server()).get('/api/v1/cart').expect(401);
  });

  it('lets an admin create a category and product with stock', async () => {
    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', auth(adminToken))
      .send({ name: 'Books', slug: 'books' })
      .expect(201);
    categoryId = (category.body as { id: string }).id;

    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId,
        name: 'Clean Architecture',
        description: 'Book',
        priceMinor: 10000,
      })
      .expect(201);
    productId = (product.body as { id: string }).id;

    await request(server())
      .post('/api/v1/admin/inventory/adjustments')
      .set('Authorization', auth(adminToken))
      .send({ productId, onHand: 5 })
      .expect(204);
  });

  it('exposes non-active products to admins but hides them from the public catalog', async () => {
    const draft = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId,
        name: 'Draft Notebook',
        description: 'Hidden',
        priceMinor: 5000,
        status: 'DRAFT',
      })
      .expect(201);
    const draftId = (draft.body as { id: string }).id;

    const adminList = await request(server())
      .get('/api/v1/admin/products?page=1&limit=100')
      .set('Authorization', auth(adminToken))
      .expect(200);
    const adminItems = (adminList.body as { items: { id: string }[] }).items;
    expect(adminItems.some((item) => item.id === draftId)).toBe(true);

    const adminGet = await request(server())
      .get(`/api/v1/admin/products/${draftId}`)
      .set('Authorization', auth(adminToken))
      .expect(200);
    expect((adminGet.body as { status: string }).status).toBe('DRAFT');

    const publicList = await request(server())
      .get('/api/v1/products?page=1&limit=100')
      .expect(200);
    const publicItems = (publicList.body as { items: { id: string }[] }).items;
    expect(publicItems.some((item) => item.id === draftId)).toBe(false);

    await request(server())
      .get(`/api/v1/products/${draftId}`)
      .expect(404);

    await request(server())
      .get('/api/v1/admin/products')
      .set('Authorization', auth(customerToken))
      .expect(403);
  });

  it('adds to cart and places an order that reserves stock', async () => {
    const cart = await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId, quantity: 2 })
      .expect(201);
    expect((cart.body as { subtotalMinor: number }).subtotalMinor).toBe(20000);

    const order = await request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(customerToken))
      .send({
        deliveryMethod: 'COURIER',
        shippingAddress: { city: 'Lviv', street: 'Main 1', postalCode: '79000' },
      })
      .expect(201);
    const body = order.body as {
      id: string;
      number: string;
      status: string;
      totalMinor: number;
      items: Array<{ productName: string; quantity: number }>;
    };
    orderId = body.id;
    expect(body.status).toBe('PENDING_PAYMENT');
    expect(body.totalMinor).toBe(25000);
    expect(body.number).toMatch(/^MH-\d{6,}$/);
    expect(body.items).toEqual([
      expect.objectContaining({ quantity: 2, imageUrl: null }),
    ]);
  });

  it('pays the order via webhook and marks it PAID', async () => {
    const payment = await request(server())
      .post(`/api/v1/orders/${orderId}/payments`)
      .set('Authorization', auth(customerToken))
      .expect(201);
    providerReference = (
      payment.body as { providerReference: string }
    ).providerReference;

    await request(server())
      .post('/api/v1/webhooks/payments/mock')
      .send({ providerReference, outcome: 'SUCCEEDED' })
      .expect(200);

    const order = await request(server())
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    expect((order.body as { status: string }).status).toBe('PAID');
  });

  it('is idempotent on a repeated webhook', async () => {
    await request(server())
      .post('/api/v1/webhooks/payments/mock')
      .send({ providerReference, outcome: 'SUCCEEDED' })
      .expect(200);
    const order = await request(server())
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', auth(customerToken))
      .expect(200);
    expect((order.body as { status: string }).status).toBe('PAID');
  });

  it('rejects an order that exceeds available stock', async () => {
    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId, quantity: 10 })
      .expect(201);

    const response = await request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(customerToken))
      .send({
        deliveryMethod: 'PICKUP',
        shippingAddress: { city: 'Lviv', street: 'Main 1', postalCode: '79000' },
      })
      .expect(409);
    expect((response.body as { code: string }).code).toBe('INSUFFICIENT_STOCK');
  });

  it('reports revenue for the paid order', async () => {
    const response = await request(server())
      .get('/api/v1/admin/reports/revenue')
      .set('Authorization', auth(adminToken))
      .expect(200);
    const body = response.body as { totalMinor: number; orderCount: number };
    expect(body.totalMinor).toBe(25000);
    expect(body.orderCount).toBe(1);
  });

  it('publishes the maximum order subtotal', async () => {
    const response = await request(server())
      .get('/api/v1/checkout/limits')
      .expect(200);
    expect(response.body).toEqual({ maxSubtotalMinor: 500_000_000 });
  });

  it('rejects a cart quantity above the product per-order limit', async () => {
    const response = await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId, quantity: 1 })
      .expect(422);
    expect(response.body).toMatchObject({
      code: 'CART_ITEM_QUANTITY_LIMIT_EXCEEDED',
      productId,
      maxQuantity: 10,
    });
  });

  it('rejects an order above the maximum subtotal', async () => {
    const luxury = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', auth(adminToken))
      .send({
        categoryId,
        name: 'Platinum Watch',
        description: 'Watch',
        priceMinor: 500_000_000,
        maxPerOrder: 2,
      })
      .expect(201);
    const luxuryId = (luxury.body as { id: string; maxPerOrder: number }).id;
    expect((luxury.body as { maxPerOrder: number }).maxPerOrder).toBe(2);

    await request(server())
      .post('/api/v1/cart/items')
      .set('Authorization', auth(customerToken))
      .send({ productId: luxuryId, quantity: 2 })
      .expect(201);

    const response = await request(server())
      .post('/api/v1/orders')
      .set('Authorization', auth(customerToken))
      .send({
        deliveryMethod: 'PICKUP',
        shippingAddress: { city: 'Lviv', street: 'Main 1', postalCode: '79000' },
      })
      .expect(422);
    expect(response.body).toMatchObject({
      code: 'ORDER_TOTAL_LIMIT_EXCEEDED',
      maxSubtotalMinor: 500_000_000,
    });
  });

  it('rejects a percentage promotion above 100%', async () => {
    const response = await request(server())
      .post('/api/v1/admin/promotions')
      .set('Authorization', auth(adminToken))
      .send({
        code: 'TOO-GENEROUS',
        discountType: 'PERCENTAGE',
        value: 150,
        minOrderMinor: 0,
        expiresAt: '2030-01-01T00:00:00.000Z',
        usageLimit: 10,
      })
      .expect(422);
    expect(response.body).toMatchObject({
      code: 'INVALID_PROMOTION_VALUE',
      maxValue: 100,
    });
  });

  it('reports revenue beyond the 32-bit integer range', async () => {
    const dataSource = app.get(DataSource);
    const maxOrderTotalMinor = 500_005_000;
    const bigOrders = 5;
    for (let index = 0; index < bigOrders; index += 1) {
      const rows = (await dataSource.query(
        `INSERT INTO orders (id, number, "customerId", status, "subtotalMinor", "discountMinor",
                             "deliveryMethod", "deliveryFeeMinor", "totalMinor", "shippingAddress",
                             "promotionId", "createdAt", "paidAt")
         VALUES (gen_random_uuid(), nextval('order_number_seq'), gen_random_uuid(), 'PAID',
                 500000000, 0, 'COURIER', 5000, $1, '{}'::jsonb, NULL, now(), now())
         RETURNING id`,
        [maxOrderTotalMinor],
      )) as Array<{ id: string }>;
      await dataSource.query(
        `INSERT INTO order_items (id, "orderId", "productId", "productName", "unitPriceMinor", quantity, "imageUrl")
         VALUES (gen_random_uuid(), $1, $2, 'Clean Architecture', 500000000, 1, NULL)`,
        [rows[0]?.id, productId],
      );
    }

    const revenue = await request(server())
      .get('/api/v1/admin/reports/revenue')
      .set('Authorization', auth(adminToken))
      .expect(200);
    expect((revenue.body as { totalMinor: number }).totalMinor).toBe(
      25000 + bigOrders * maxOrderTotalMinor,
    );

    const topProducts = await request(server())
      .get('/api/v1/admin/reports/top-products')
      .set('Authorization', auth(adminToken))
      .expect(200);
    const [top] = topProducts.body as Array<{ revenueMinor: number }>;
    expect(top?.revenueMinor).toBe(20000 + bigOrders * 500_000_000);

    const byCategory = await request(server())
      .get('/api/v1/admin/reports/sales-by-category')
      .set('Authorization', auth(adminToken))
      .expect(200);
    const [category] = byCategory.body as Array<{ revenueMinor: number }>;
    expect(category?.revenueMinor).toBe(20000 + bigOrders * 500_000_000);
  });
});

type App = Parameters<typeof request>[0];
