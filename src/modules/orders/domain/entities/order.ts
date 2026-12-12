import { randomUUID } from 'node:crypto';
import type { DeliveryMethodCode } from '../delivery-method.js';
import type { OrderNumber } from '../order-number.js';
import { InvalidOrderTransitionError } from '../errors/invalid-order-transition.error.js';
import {
  assertSubtotalWithinLimit,
  assertTotalPayable,
} from '../order-limits.js';
import {
  ALLOWED_ORDER_TRANSITIONS,
  CAPTURED_PAYMENT_STATUSES,
  type OrderStatus,
} from '../order-status.js';
import type { ShippingAddress } from '../shipping-address.js';
import { OrderItem } from './order-item.js';

export interface CreateOrderInput {
  number: OrderNumber;
  customerId: string;
  items: OrderItem[];
  subtotalMinor: number;
  discountMinor: number;
  deliveryMethod: DeliveryMethodCode;
  deliveryFeeMinor: number;
  shippingAddress: ShippingAddress;
  promotionId: string | null;
}

export class Order {
  constructor(
    public readonly id: string,
    public readonly number: OrderNumber,
    public readonly customerId: string,
    public status: OrderStatus,
    public readonly items: OrderItem[],
    public readonly subtotalMinor: number,
    public readonly discountMinor: number,
    public readonly deliveryMethod: DeliveryMethodCode,
    public readonly deliveryFeeMinor: number,
    public readonly totalMinor: number,
    public readonly shippingAddress: ShippingAddress,
    public readonly promotionId: string | null,
    public readonly createdAt: Date,
    public paidAt: Date | null,
  ) {}

  static create(input: CreateOrderInput): Order {
    assertSubtotalWithinLimit(input.subtotalMinor);
    const totalMinor =
      input.subtotalMinor - input.discountMinor + input.deliveryFeeMinor;
    assertTotalPayable(totalMinor);
    return new Order(
      randomUUID(),
      input.number,
      input.customerId,
      'PENDING_PAYMENT',
      input.items,
      input.subtotalMinor,
      input.discountMinor,
      input.deliveryMethod,
      input.deliveryFeeMinor,
      totalMinor,
      input.shippingAddress,
      input.promotionId,
      new Date(),
      null,
    );
  }

  markPaid(paidAt: Date): void {
    this.transitionTo('PAID');
    this.paidAt = paidAt;
  }

  cancel(): void {
    this.transitionTo('CANCELLED');
  }

  canBeCancelled(): boolean {
    return ALLOWED_ORDER_TRANSITIONS[this.status].includes('CANCELLED');
  }

  hasCapturedPayment(): boolean {
    return CAPTURED_PAYMENT_STATUSES.includes(this.status);
  }

  changeStatus(next: OrderStatus): void {
    this.transitionTo(next);
  }

  private transitionTo(next: OrderStatus): void {
    if (!ALLOWED_ORDER_TRANSITIONS[this.status].includes(next)) {
      throw new InvalidOrderTransitionError();
    }
    this.status = next;
  }
}
