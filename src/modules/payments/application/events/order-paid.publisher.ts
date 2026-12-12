import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ORDER_PAID_OBSERVERS,
  type OrderPaidEvent,
  type OrderPaidObserver,
} from './order-paid.event.js';

@Injectable()
export class OrderPaidPublisher {
  private readonly logger = new Logger(OrderPaidPublisher.name);
  private readonly observers: Set<OrderPaidObserver>;

  constructor(@Inject(ORDER_PAID_OBSERVERS) observers: OrderPaidObserver[]) {
    this.observers = new Set(observers);
  }

  subscribe(observer: OrderPaidObserver): () => void {
    this.observers.add(observer);
    return () => this.unsubscribe(observer);
  }

  unsubscribe(observer: OrderPaidObserver): void {
    this.observers.delete(observer);
  }

  async publish(event: OrderPaidEvent): Promise<void> {
    for (const observer of Array.from(this.observers)) {
      try {
        await observer.handle(event);
      } catch (error) {
        this.logger.error(
          `${observer.constructor.name} failed for paid order ${event.orderId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }
}
