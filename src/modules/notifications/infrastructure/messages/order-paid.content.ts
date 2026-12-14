import type { OrderEmailLine } from '../../public/order-email-line.js';
import type { BrandedEmailContent } from '../templates/email-block.js';
import { formatHryvnias, orderItemsBlock } from './order-lines.content.js';

export interface OrderPaidContentValues {
  orderNumber: string;
  ordersUrl: string;
  lines: readonly OrderEmailLine[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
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
      orderItemsBlock(values.lines),
      { kind: 'details', rows: summaryRows(values) },
      { kind: 'button', label: 'Мої замовлення', url: values.ordersUrl },
    ],
    footnote: 'Ви отримали цей лист, бо оформили замовлення в M&H.',
  };
}
