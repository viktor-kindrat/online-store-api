import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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

  it('refuses auth requests sent from a foreign origin', async () => {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: 'nobody@example.com', password: 'password123' })
      .expect(403);

    expect(response.body).toMatchObject({ status: 403, title: 'Untrusted origin' });
  });

  it('accepts auth requests from the storefront origin', async () => {
    const storefront = app
      .get(ConfigService)
      .getOrThrow<string>('CORS_ORIGIN')
      .split(',')[0]
      ?.trim();

    await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', storefront ?? '')
      .send({ email: 'nobody@example.com', password: 'password123' })
      .expect(401);
  });

  it('requires the CSRF token for a cookie session even when a bearer token is sent', async () => {
    await request(server())
      .post('/api/v1/admin/categories')
      .set('Cookie', `access_token=${adminToken}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Belts', slug: 'belts' })
      .expect(403);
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
