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

type App = Parameters<typeof request>[0];

describe('HTTP hardening (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;

  const server = (): App => app.getHttpServer() as App;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
    await app
      .get(DataSource)
      .query('TRUNCATE TABLE products, categories RESTART IDENTITY CASCADE');
    adminToken = await app
      .get<TokenService>(TOKEN_SERVICE)
      .issueAccessToken({ sub: randomUUID(), role: 'ADMIN' });
  });

  afterAll(async () => {
    await app.close();
  });

  it('sends security headers and hides the framework', async () => {
    const response = await request(server()).get('/api/v1/categories').expect(200);

    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
  });

  it('keeps a well-formed request id from the client', async () => {
    const response = await request(server())
      .get('/api/v1/categories')
      .set('X-Request-Id', 'trace-42.a_b')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('trace-42.a_b');
  });

  it('replaces a request id that is not a safe token', async () => {
    const response = await request(server())
      .get('/api/v1/categories')
      .set('X-Request-Id', `<script>${'x'.repeat(200)}`)
      .expect(200);

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('stores product descriptions without executable markup', async () => {
    const category = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bags', slug: 'bags' })
      .expect(201);
    const product = await request(server())
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId: (category.body as { id: string }).id,
        name: 'Tote',
        description: '<p onmouseover="steal()">Шкіра</p><script>alert(1)</script>',
        priceMinor: 100000,
      })
      .expect(201);

    expect((product.body as { description: string }).description).toBe('<p>Шкіра</p>');
  });
});
