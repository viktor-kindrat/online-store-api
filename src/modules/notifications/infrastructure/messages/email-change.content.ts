import type { BrandedEmailContent } from '../templates/email-block.js';

export interface EmailChangeContentValues {
  code: string;
  expiresInMinutes: number;
}

export function emailChangeContent(values: EmailChangeContentValues): BrandedEmailContent {
  return {
    subject: `${values.code} — код для зміни пошти M&H`,
    preheader: `Ваш код підтвердження: ${values.code}. Дійсний ${values.expiresInMinutes} хв.`,
    heading: 'Підтвердіть нову пошту',
    greeting: 'Вітаємо!',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Цю адресу вказали як нову пошту акаунта M&H. Щоб завершити зміну, введіть цей код у своєму профілі:',
      },
      { kind: 'code', value: values.code, caption: 'Ваш код підтвердження' },
      {
        kind: 'note',
        text: `Код дійсний ${values.expiresInMinutes} хв. Нікому його не повідомляйте — працівники M&H ніколи не просять код.`,
      },
    ],
    footnote:
      'Якщо ви не змінювали пошту в M&H, просто проігноруйте цей лист — без коду адресу не буде змінено.',
  };
}
