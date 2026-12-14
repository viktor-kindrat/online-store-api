import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import type { OrderPaidNotice } from '../../public/order-paid-notifier.port.js';
import { StoreLinks } from '../links/store-links.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';
import { OrderPaidMail } from './order-paid.mail.js';

const config = new ConfigService<Env, true>({
  WEB_PUBLIC_URL: 'https://shop.example.com',
});
const links = new StoreLinks(config);
const mail = new OrderPaidMail(new BrandedEmailLayout(links), links);

function notice(overrides: Partial<OrderPaidNotice> = {}): OrderPaidNotice {
  return {
    email: 'buyer@example.com',
    orderNumber: 'MH-000006',
    lines: [
      {
        name: 'Вовняний шарф',
        quantity: 2,
        unitPriceMinor: 41900,
        lineTotalMinor: 83800,
      },
      {
        name: 'Шкіряний ремінь',
        quantity: 1,
        unitPriceMinor: 120000,
        lineTotalMinor: 120000,
      },
    ],
    subtotalMinor: 203800,
    discountMinor: 0,
    deliveryFeeMinor: 0,
    totalMinor: 203800,
    ...overrides,
  };
}

describe('OrderPaidMail', () => {
  it('lists every ordered item with its quantity and price', () => {
    const content = mail.render(notice());

    expect(String(content.html)).toContain('Вовняний шарф');
    expect(String(content.html)).toContain('Шкіряний ремінь');
    expect(content.text).toMatch(
      /Вовняний шарф \(2 × 419,00\s₴\) — 838,00\s₴/u,
    );
  });

  it('shows free delivery and hides an absent discount', () => {
    const content = mail.render(notice());

    expect(content.text).toContain('Доставка: Безкоштовно');
    expect(content.text).not.toContain('Знижка');
  });

  it('shows the discount and the delivery fee when there are any', () => {
    const content = mail.render(
      notice({
        discountMinor: 20000,
        deliveryFeeMinor: 7000,
        totalMinor: 190800,
      }),
    );

    expect(content.text).toMatch(/Знижка: −200,00\s₴/u);
    expect(content.text).toMatch(/Доставка: 70,00\s₴/u);
    expect(content.text).toMatch(/Сплачено: 1\s908,00\s₴/u);
  });
});
