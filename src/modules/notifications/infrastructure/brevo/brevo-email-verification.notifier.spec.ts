import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { EmailDeliveryFailedError } from '../email-delivery-failed.error.js';
import { StoreLinks } from '../links/store-links.js';
import { BrevoEmailVerificationNotifier } from './brevo-email-verification.notifier.js';
import { BrevoTransactionalEmailClient } from './brevo-transactional-email.client.js';

const TEMPLATE_ID = 7;
const TEN_MINUTES_MS = 10 * 60_000;

function setup(response: Response) {
  const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(response);
  const links = new StoreLinks(
    new ConfigService<Env, true>({
      WEB_PUBLIC_URL: 'https://shop.example.com',
    }),
  );
  const notifier = new BrevoEmailVerificationNotifier(
    new BrevoTransactionalEmailClient('test-key', fetchFn),
    TEMPLATE_ID,
    links,
  );
  return { notifier, fetchFn };
}

const NOTICE = {
  email: 'buyer@example.com',
  code: '042917',
  expiresAt: new Date(Date.now() + TEN_MINUTES_MS),
};

describe('BrevoEmailVerificationNotifier', () => {
  it('sends the Brevo template with the code, lifetime and verification link', async () => {
    const { notifier, fetchFn } = setup(
      new Response('{"messageId":"m"}', { status: 201 }),
    );

    await notifier.sendVerificationCode(NOTICE);

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(new Headers(init?.headers).get('api-key')).toBe('test-key');
    expect(JSON.parse(init?.body as string)).toEqual({
      to: [{ email: 'buyer@example.com' }],
      templateId: TEMPLATE_ID,
      params: {
        code: '042917',
        expiresInMinutes: 10,
        verifyUrl:
          'https://shop.example.com/verify-email?email=buyer%40example.com',
        storeUrl: 'https://shop.example.com',
      },
    });
  });

  it('reports a rejected request as a delivery failure', async () => {
    const { notifier } = setup(
      new Response('{"code":"unauthorized"}', { status: 401 }),
    );

    await expect(notifier.sendVerificationCode(NOTICE)).rejects.toBeInstanceOf(
      EmailDeliveryFailedError,
    );
  });
});
