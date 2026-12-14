import type { OrderPaidLine } from '../../public/order-paid-notifier.port.js';
import type { BrandedEmailContent } from '../templates/email-block.js';

export interface OrderPaidContentValues {
  orderNumber: string;
  ordersUrl: string;
  lines: readonly OrderPaidLine[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

const HRYVNIA = new Intl.NumberFormat('uk-UA', {
  style: 'currency',
  currency: 'UAH',
});

export function formatHryvnias(amountMinor: number): string {
  return HRYVNIA.format(amountMinor / 100);
}

function summaryRows(values: OrderPaidContentValues) {
  const discount =
    values.discountMinor > 0
      ? [{ label: 'Знижка', value: `−${formatHryvnias(values.discountMinor)}` }]
      : [];
  return [
    { label: 'Замовлення', value: values.orderNumber },
    { label: 'Товари', value: formatHryvnias(values.subtotalMinor) },
    ...discount,
    {
      label: 'Доставка',
      value:
        values.deliveryFeeMinor > 0
          ? formatHryvnias(values.deliveryFeeMinor)
          : 'Безкоштовно',
    },
    { label: 'Сплачено', value: formatHryvnias(values.totalMinor) },
  ];
}

export function orderPaidContent(
  values: OrderPaidContentValues,
): BrandedEmailContent {
  const total = formatHryvnias(values.totalMinor);
  return {
    subject: `Замовлення ${values.orderNumber} оплачено — M&H`,
    preheader: `Ми отримали оплату ${total} за замовлення ${values.orderNumber}.`,
    heading: 'Дякуємо за оплату',
    greeting: 'Вітаємо!',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Оплату отримано, і ми вже готуємо ваше замовлення до відправлення. Повідомимо, щойно воно вирушить.',
      },
      {
        kind: 'items',
        rows: values.lines.map((line) => ({
          name: line.name,
          meta: `${line.quantity} × ${formatHryvnias(line.unitPriceMinor)}`,
          value: formatHryvnias(line.lineTotalMinor),
        })),
      },
      { kind: 'details', rows: summaryRows(values) },
      { kind: 'button', label: 'Мої замовлення', url: values.ordersUrl },
    ],
    footnote: 'Ви отримали цей лист, бо оформили замовлення в M&H.',
  };
}
