import type { INestApplication } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import request from 'supertest';

type App = Parameters<typeof request>[0];

const CODE_PATTERN = /\b(\d{6})\b/;

export function mailbox(app: INestApplication): InMemoryMailTransport {
  const transport = app.get(MailTransport, { strict: false });
  if (!(transport instanceof InMemoryMailTransport)) {
    throw new Error('e2e tests expect MAIL_TRANSPORT=memory');
  }
  return transport;
}

export function latestVerificationCode(app: INestApplication, email: string): string {
  const mail = mailbox(app).assertSent({ to: email });
  const code = CODE_PATTERN.exec(mail.subject)?.[1];
  if (!code) {
    throw new Error(`No verification code in "${mail.subject}"`);
  }
  return code;
}

export async function registerVerifiedCustomer(
  app: INestApplication,
  email: string,
  password: string,
): Promise<string> {
  const server = app.getHttpServer() as App;
  await request(server).post('/api/v1/auth/register').send({ email, password }).expect(201);
  const confirmed = await request(server)
    .post('/api/v1/auth/email-verification/confirm')
    .send({ email, code: latestVerificationCode(app, email) })
    .expect(200);
  return (confirmed.body as { id: string }).id;
}
