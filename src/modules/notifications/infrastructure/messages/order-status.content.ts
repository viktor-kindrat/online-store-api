import type { OrderEmailLine } from '../../public/order-email-line.js';
import type { NotifiableOrderStatus } from '../../public/order-status-notifier.port.js';
import type { BrandedEmailContent } from '../templates/email-block.js';
import { formatHryvnias, orderItemsBlock } from './order-lines.content.js';

export interface OrderStatusContentValues {
  orderNumber: string;
  status: NotifiableOrderStatus;
  ordersUrl: string;
  lines: readonly OrderEmailLine[];
  totalMinor: number;
  refund: string | null;
}

interface StatusCopy {
  subject: string;
  label: string;
  heading: string;
  preheader: string;
  paragraph: string;
}

const STATUS_COPY: Record<NotifiableOrderStatus, StatusCopy> = {
  PROCESSING: {
    subject: 'комплектується',
    label: 'Комплектується',
    heading: 'Збираємо ваше замовлення',
    preheader: 'Ми почали комплектувати замовлення',
    paragraph:
      'Ми почали комплектувати ваше замовлення. Щойно передамо його службі доставки, надішлемо ще один лист.',
  },
  SHIPPED: {
    subject: 'відправлено',
    label: 'Відправлено',
    heading: 'Замовлення вже в дорозі',
    preheader: 'Ми передали замовлення службі доставки',
    paragraph:
      'Ми передали ваше замовлення службі доставки. Повідомимо, коли воно буде доставлене.',
  },
  DELIVERED: {
    subject: 'доставлено',
    label: 'Доставлено',
    heading: 'Замовлення доставлено',
    preheader: 'Ваше замовлення доставлено',
    paragraph:
      'Замовлення доставлено. Дякуємо, що обрали M&H, — сподіваємося, покупка вам сподобається.',
  },
  CANCELLED: {
    subject: 'скасовано',
    label: 'Скасовано',
    heading: 'Замовлення скасовано',
    preheader: 'Замовлення скасовано, кошти не списано',
    paragraph:
      'Замовлення скасовано, оплата за нього не списувалась. Ви можете оформити нове замовлення будь-коли.',
  },
};

function refundCopy(refund: string): StatusCopy {
  return {
    ...STATUS_COPY.CANCELLED,
    preheader: `Замовлення скасовано, ${refund} повертаємо на картку`,
    paragraph: `Замовлення скасовано, і ми повернули ${refund} на вашу картку. Залежно від банку кошти надійдуть протягом кількох робочих днів.`,
  };
}

function copyFor(values: OrderStatusContentValues): StatusCopy {
  return values.status === 'CANCELLED' && values.refund
    ? refundCopy(values.refund)
    : STATUS_COPY[values.status];
}

export function orderStatusContent(
  values: OrderStatusContentValues,
): BrandedEmailContent {
  const copy = copyFor(values);
  const refundRows = values.refund
    ? [{ label: 'Повернення', value: values.refund }]
    : [];
  return {
    subject: `Замовлення ${values.orderNumber} ${copy.subject} — M&H`,
    preheader: `${copy.preheader}: ${values.orderNumber}.`,
    heading: copy.heading,
    greeting: 'Вітаємо!',
    blocks: [
      { kind: 'paragraph', text: copy.paragraph },
      orderItemsBlock(values.lines),
      {
        kind: 'details',
        rows: [
          { label: 'Замовлення', value: values.orderNumber },
          { label: 'Статус', value: copy.label },
          {
            label: 'Сума замовлення',
            value: formatHryvnias(values.totalMinor),
          },
          ...refundRows,
        ],
      },
      { kind: 'button', label: 'Мої замовлення', url: values.ordersUrl },
    ],
    footnote: 'Ви отримали цей лист, бо оформили замовлення в M&H.',
  };
}
