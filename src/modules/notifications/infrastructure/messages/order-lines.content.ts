import type { OrderEmailLine } from '../../public/order-email-line.js';
import type { ItemsBlock } from '../templates/email-block.js';

const HRYVNIA = new Intl.NumberFormat('uk-UA', {
  style: 'currency',
  currency: 'UAH',
});

export function formatHryvnias(amountMinor: number): string {
  return HRYVNIA.format(amountMinor / 100);
}

export function orderItemsBlock(lines: readonly OrderEmailLine[]): ItemsBlock {
  return {
    kind: 'items',
    rows: lines.map((line) => ({
      name: line.name,
      meta: `${line.quantity} × ${formatHryvnias(line.unitPriceMinor)}`,
      value: formatHryvnias(line.lineTotalMinor),
    })),
  };
}
