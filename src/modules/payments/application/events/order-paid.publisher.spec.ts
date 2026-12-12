import { describe, expect, it, vi } from 'vitest';
import type { OrderPaidEvent, OrderPaidObserver } from './order-paid.event.js';
import { OrderPaidPublisher } from './order-paid.publisher.js';

const EVENT: OrderPaidEvent = { orderId: 'order-1', amountMinor: 1000 };

function observer(handle: OrderPaidObserver['handle'] = () => undefined) {
  return { handle: vi.fn<OrderPaidObserver['handle']>(handle) };
}

describe('OrderPaidPublisher', () => {
  it('notifies every observer even when one of them fails', async () => {
    const failing = observer(() => Promise.reject(new Error('mail is down')));
    const audit = observer();
    const publisher = new OrderPaidPublisher([failing, audit]);

    await expect(publisher.publish(EVENT)).resolves.toBeUndefined();
    expect(failing.handle).toHaveBeenCalledWith(EVENT);
    expect(audit.handle).toHaveBeenCalledWith(EVENT);
  });

  it('lets observers subscribe and unsubscribe at runtime', async () => {
    const publisher = new OrderPaidPublisher([]);
    const late = observer();

    const unsubscribe = publisher.subscribe(late);
    await publisher.publish(EVENT);
    unsubscribe();
    await publisher.publish(EVENT);

    expect(late.handle).toHaveBeenCalledOnce();
  });
});
