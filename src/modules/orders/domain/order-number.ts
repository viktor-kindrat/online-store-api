export class OrderNumber {
  private static readonly PREFIX = 'MH';
  private static readonly MIN_DIGITS = 6;

  private constructor(public readonly sequence: number) {}

  static of(sequence: number): OrderNumber {
    return new OrderNumber(sequence);
  }

  toString(): string {
    const digits = String(this.sequence).padStart(OrderNumber.MIN_DIGITS, '0');
    return `${OrderNumber.PREFIX}-${digits}`;
  }
}
