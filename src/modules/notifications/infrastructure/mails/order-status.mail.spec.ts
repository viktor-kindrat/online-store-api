import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import { NOTIFIABLE_ORDER_STATUSES } from '../../public/order-status-notifier.port.js';
import { StoreLinks } from '../links/store-links.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';
import { OrderStatusMail } from './order-status.mail.js';

const config = new ConfigService<Env, true>({
  WEB_PUBLIC_URL: 'https://shop.example.com',
});
const links = new StoreLinks(config);
const mail = new OrderStatusMail(new BrandedEmailLayout(links), links);
const ORDER = {
  lines: [
    {
      name: 'Вовняний шарф',
      quantity: 2,
      unitPriceMinor: 41900,
      lineTotalMinor: 83800,
    },
  ],
  totalMinor: 83800,
};

describe('OrderStatusMail', () => {
  it.each(NOTIFIABLE_ORDER_STATUSES)(
    'renders a %s email with the order number and a link to orders',
    (status) => {
      const content = mail.render({
        ...ORDER,
        email: 'buyer@example.com',
        orderNumber: 'MH-000042',
        status,
      });

      expect(content.subject).toContain('MH-000042');
      expect(String(content.html)).toContain('https://shop.example.com/orders');
      expect(content.text).toContain('MH-000042');
    },
  );

  it('tells the customer a shipped order is on its way', () => {
    const content = mail.render({
      ...ORDER,
      email: 'b@example.com',
      orderNumber: 'MH-000042',
      status: 'SHIPPED',
    });

    expect(content.subject).toBe('Замовлення MH-000042 відправлено — M&H');
  });

  it('tells the customer how much is refunded for a cancelled paid order', () => {
    const content = mail.render({
      ...ORDER,
      email: 'b@example.com',
      orderNumber: 'MH-000042',
      status: 'CANCELLED',
      refundedMinor: 250000,
    });

    expect(content.text).toMatch(/повернули 2\s?500,00\s₴/u);
    expect(content.text).toContain('Повернення');
  });

  it('says nothing was charged for a cancelled unpaid order', () => {
    const content = mail.render({
      ...ORDER,
      email: 'b@example.com',
      orderNumber: 'MH-000042',
      status: 'CANCELLED',
    });

    expect(content.text).toContain('оплата за нього не списувалась');
    expect(content.text).not.toContain('Повернення');
  });

  it.each(NOTIFIABLE_ORDER_STATUSES)(
    'lists the ordered items and the order total in a %s email',
    (status) => {
      const content = mail.render({
        ...ORDER,
        email: 'b@example.com',
        orderNumber: 'MH-000042',
        status,
      });

      expect(content.text).toMatch(
        /Вовняний шарф \(2 × 419,00\s₴\) — 838,00\s₴/u,
      );
      expect(content.text).toMatch(/Сума замовлення: 838,00\s₴/u);
    },
  );
});
