import type { BrandedEmailContent } from '../templates/email-block.js';

export interface EmailVerificationContentValues {
  code: string;
  expiresInMinutes: string;
  verifyUrl: string;
}

export function emailVerificationContent(
  values: EmailVerificationContentValues,
): BrandedEmailContent {
  return {
    subject: `${values.code} — код підтвердження пошти M&H`,
    preheader: `Ваш код підтвердження: ${values.code}. Дійсний ${values.expiresInMinutes} хв.`,
    heading: 'Підтвердіть електронну пошту',
    greeting: 'Вітаємо в M&H!',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Дякуємо за реєстрацію. Щоб завершити створення акаунта й оформлювати замовлення, введіть цей код на сторінці підтвердження:',
      },
      { kind: 'code', value: values.code, caption: 'Ваш код підтвердження' },
      { kind: 'button', label: 'Підтвердити пошту', url: values.verifyUrl },
      {
        kind: 'note',
        text: `Код дійсний ${values.expiresInMinutes} хв. Нікому його не повідомляйте — працівники M&H ніколи не просять код.`,
      },
    ],
    footnote:
      'Якщо ви не реєструвалися в M&H, просто проігноруйте цей лист — акаунт не буде активовано.',
  };
}
