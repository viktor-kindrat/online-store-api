import type { BrandedEmailContent } from '../templates/email-block.js';

export interface OrderPaidContentValues {
  orderNumber: string;
  total: string;
  ordersUrl: string;
}

const HRYVNIA = new Intl.NumberFormat('uk-UA', {
  style: 'currency',
  currency: 'UAH',
});

export function formatHryvnias(amountMinor: number): string {
  return HRYVNIA.format(amountMinor / 100);
}

export function orderPaidContent(
  values: OrderPaidContentValues,
): BrandedEmailContent {
  return {
    subject: `Замовлення ${values.orderNumber} оплачено — M&H`,
    preheader: `Ми отримали оплату ${values.total} за замовлення ${values.orderNumber}.`,
    heading: 'Дякуємо за оплату',
    greeting: 'Вітаємо!',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Оплату отримано, і ми вже готуємо ваше замовлення до відправлення. Повідомимо, щойно воно вирушить.',
      },
      {
        kind: 'details',
        rows: [
          { label: 'Замовлення', value: values.orderNumber },
          { label: 'Сплачено', value: values.total },
        ],
      },
      { kind: 'button', label: 'Мої замовлення', url: values.ordersUrl },
    ],
    footnote: 'Ви отримали цей лист, бо оформили замовлення в M&H.',
  };
}
