import { describe, expect, it } from 'vitest';
import { PaymentNotRefundableError } from '../errors/payment-not-refundable.error.js';
import { Payment } from './payment.js';

function capturedPayment(): Payment {
  const payment = Payment.create('order-1', 15000, 'mock');
  payment.addAttempt('ref-failed');
  payment.markFailed('ref-failed');
  payment.addAttempt('ref-ok');
  payment.markSucceeded('ref-ok');
  return payment;
}

describe('Payment', () => {
  it('refunds the attempt that captured the funds', () => {
    const payment = capturedPayment();

    expect(payment.capturedReference()).toBe('ref-ok');
    payment.markRefunded();

    expect(payment.status).toBe('REFUNDED');
    expect(payment.isCaptured()).toBe(false);
    expect(payment.isSettled()).toBe(true);
    expect(
      payment.attempts.map((attempt) => [attempt.providerReference, attempt.status]),
    ).toEqual([
      ['ref-failed', 'FAILED'],
      ['ref-ok', 'REFUNDED'],
    ]);
  });

  it('refuses to refund a payment that never captured funds', () => {
    const payment = Payment.create('order-1', 15000, 'mock');
    payment.addAttempt('ref-failed');
    payment.markFailed('ref-failed');

    expect(() => payment.markRefunded()).toThrow(PaymentNotRefundableError);
  });

  it('refuses to refund the same payment twice', () => {
    const payment = capturedPayment();
    payment.markRefunded();

    expect(() => payment.markRefunded()).toThrow(PaymentNotRefundableError);
  });
});
