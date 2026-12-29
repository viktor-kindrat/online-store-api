import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { latestVerificationCode, mailbox } from './support/email-verification.js';

type App = Parameters<typeof request>[0];

const EMAIL = 'verify-me@example.com';
const PASSWORD = 'customer123';
const ADDRESS = { city: 'Lviv', street: 'Main', postalCode: '79000' };

function cookieHeader(response: request.Response): string[] {
  const raw = response.headers['set-cookie'] as string[] | string | undefined;
  return raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
}

describe('Email verification (e2e)', () => {
  let app: INestApplication;
  const server = (): App => app.getHttpServer() as App;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
    await app
      .get(DataSource)
      .query('TRUNCATE TABLE user_accounts RESTART IDENTITY CASCADE');
    mailbox(app).clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers without granting a session and emails a code', async () => {
    const response = await request(server())
      .post('/api/v1/auth/register')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(201);

    expect(response.body).toMatchObject({ email: EMAIL });
    expect(cookieHeader(response).some((cookie) => cookie.startsWith('access_token='))).toBe(false);
    const mail = mailbox(app).assertSent({ to: EMAIL });
    expect(mail.link('/verify-email').searchParams.get('email')).toBe(EMAIL);
  });

  it('throttles an immediate resend', async () => {
    const response = await request(server())
      .post('/api/v1/auth/email-verification/code')
      .send({ email: EMAIL })
      .expect(429);

    expect(response.body).toMatchObject({ code: 'VERIFICATION_CODE_THROTTLED' });
    expect((response.body as { retryAfterSeconds: number }).retryAfterSeconds).toBeGreaterThan(0);
  });

  it('lets an unverified customer sign in but not place an order', async () => {
    const agent = request.agent(server());
    const login = await agent
      .post('/api/v1/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);
    expect(login.body).toMatchObject({ emailVerified: false });

    const csrf = await agent.get('/api/v1/auth/csrf').expect(200);
    const order = await agent
      .post('/api/v1/orders')
      .set('X-CSRF-Token', (csrf.body as { csrfToken: string }).csrfToken)
      .set('Idempotency-Key', 'unverified-order')
      .send({ deliveryMethod: 'COURIER', shippingAddress: ADDRESS })
      .expect(403);
    expect(order.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
  });

  it('rejects a wrong code', async () => {
    const wrong = latestVerificationCode(app, EMAIL) === '000000' ? '111111' : '000000';
    const response = await request(server())
      .post('/api/v1/auth/email-verification/confirm')
      .send({ email: EMAIL, code: wrong })
      .expect(400);

    expect(response.body).toMatchObject({ code: 'INVALID_VERIFICATION_CODE' });
  });

  it('confirms the code and grants a session', async () => {
    const response = await request(server())
      .post('/api/v1/auth/email-verification/confirm')
      .send({ email: EMAIL, code: latestVerificationCode(app, EMAIL) })
      .expect(200);

    expect(response.body).toMatchObject({ email: EMAIL, emailVerified: true });
    expect(cookieHeader(response).some((cookie) => cookie.startsWith('access_token='))).toBe(true);
  });

  it('changes the email only after the code from the new address is confirmed', async () => {
    const newEmail = 'changed@example.com';
    const agent = request.agent(server());
    await agent.post('/api/v1/auth/login').send({ email: EMAIL, password: PASSWORD }).expect(200);
    const csrf = await agent.get('/api/v1/auth/csrf').expect(200);
    const csrfToken = (csrf.body as { csrfToken: string }).csrfToken;
    const post = (path: string, body: object): request.Test =>
      agent.post(`/api/v1/auth/email-change/${path}`).set('X-CSRF-Token', csrfToken).send(body);

    await request(server())
      .post('/api/v1/auth/email-change/code')
      .send({ newEmail })
      .expect(401);
    await post('code', { newEmail }).expect(202);
    const before = await agent.get('/api/v1/auth/me').expect(200);
    expect(before.body).toMatchObject({ email: EMAIL });

    const code = latestVerificationCode(app, newEmail);
    await post('confirm', { code: code === '000000' ? '111111' : '000000' }).expect(400);
    await post('confirm', { code }).expect(200);
    const after = await agent.get('/api/v1/auth/me').expect(200);
    expect(after.body).toMatchObject({ email: newEmail, emailVerified: true });

    await request(server())
      .post('/api/v1/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(401);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ email: newEmail, password: PASSWORD })
      .expect(200);
  });

  it('refuses to send a code to an already verified account', async () => {
    await request(server())
      .post('/api/v1/auth/email-verification/code')
      .send({ email: 'changed@example.com' })
      .expect(409);
  });
});
