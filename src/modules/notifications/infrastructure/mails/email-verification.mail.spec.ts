import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { StoreLinks } from '../links/store-links.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';
import { EmailVerificationMail } from './email-verification.mail.js';

const STORE_URL = 'https://shop.example.com/';
const TEN_MINUTES_MS = 10 * 60_000;

function render(email = 'buyer+test@example.com') {
  const config = new ConfigService<Env, true>({ WEB_PUBLIC_URL: STORE_URL });
  const links = new StoreLinks(config);
  const mail = new EmailVerificationMail(new BrandedEmailLayout(links), links);
  return mail.render({
    email,
    code: '042917',
    expiresAt: new Date(Date.now() + TEN_MINUTES_MS),
  });
}

describe('EmailVerificationMail', () => {
  it('puts the code in the subject, HTML and text parts', () => {
    const content = render();

    expect(content.subject).toContain('042917');
    expect(String(content.html)).toContain('042917');
    expect(content.text).toContain('Ваш код підтвердження: 042917');
    expect(content.text).toContain('Код дійсний 10 хв.');
  });

  it('shows the store logo and greets the customer', () => {
    const html = String(render().html);

    expect(html).toContain('src="https://shop.example.com/logo.png"');
    expect(html).toContain('Вітаємо в M&amp;H!');
  });

  it('links to the verification page with the email prefilled', () => {
    const html = String(render().html);

    expect(html).toContain(
      'href="https://shop.example.com/verify-email?email=buyer%2Btest%40example.com"',
    );
  });

  it('escapes user-controlled values', () => {
    const content = render('"><script>@example.com');

    expect(String(content.html)).not.toContain('<script>');
  });
});
