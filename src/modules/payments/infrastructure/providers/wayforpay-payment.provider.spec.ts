import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { PaymentRefundFailedError } from '../../domain/errors/payment-refund-failed.error.js';
import {
  WayForPayPaymentProvider,
  type HttpFetch,
  type WayForPayConfig,
} from './wayforpay-payment.provider.js';

const config: WayForPayConfig = {
  merchantAccount: 'test_merch_n1',
  secretKey: 'flk3409refn54t54t*FNJRET',
  merchantDomainName: 'www.example.com',
  serviceUrl: 'https://api.example.com/api/v1/webhooks/payments/wayforpay',
  returnUrl: 'https://shop.example.com/orders',
};

function md5(secret: string, parts: ReadonlyArray<string | number>): string {
  return createHmac('md5', secret).update(parts.join(';')).digest('hex');
}

describe('WayForPayPaymentProvider', () => {
  it('signs the purchase form with the documented field order', async () => {
    const provider = new WayForPayPaymentProvider(config);

    const session = await provider.createPayment({
      orderId: 'order-1',
      amountMinor: 154736,
    });

    const fields = session.formFields ?? {};
    expect(session.method).toBe('POST');
    expect(session.redirectUrl).toBe('https://secure.wayforpay.com/pay');
    expect(fields.amount).toBe(1547.36);
    expect(fields.currency).toBe('UAH');

    const expected = md5(config.secretKey, [
      config.merchantAccount,
      config.merchantDomainName,
      String(fields.orderReference),
      Number(fields.orderDate),
      1547.36,
      'UAH',
      'Order order-1',
      1,
      1547.36,
    ]);
    expect(fields.merchantSignature).toBe(expected);
    expect(session.providerReference).toBe(fields.orderReference);
  });

  it('accepts a correctly signed webhook and reports the outcome', () => {
    const provider = new WayForPayPaymentProvider(config);
    const base = {
      merchantAccount: config.merchantAccount,
      orderReference: 'order-1-abc',
      amount: '1547.36',
      currency: 'UAH',
      authCode: '123456',
      cardPan: '44****1111',
      transactionStatus: 'Approved',
      reasonCode: '1100',
    };
    const merchantSignature = md5(config.secretKey, [
      base.merchantAccount,
      base.orderReference,
      base.amount,
      base.currency,
      base.authCode,
      base.cardPan,
      base.transactionStatus,
      base.reasonCode,
    ]);

    const event = provider.verifyWebhook({ ...base, merchantSignature });

    expect(event.outcome).toBe('SUCCEEDED');
    expect(event.providerReference).toBe('order-1-abc');
  });

  it('marks a declined transaction as FAILED when the signature is valid', () => {
    const provider = new WayForPayPaymentProvider(config);
    const base = {
      merchantAccount: config.merchantAccount,
      orderReference: 'order-2',
      amount: '500.00',
      currency: 'UAH',
      authCode: '',
      cardPan: '44****1111',
      transactionStatus: 'Declined',
      reasonCode: '1101',
    };
    const merchantSignature = md5(config.secretKey, [
      base.merchantAccount,
      base.orderReference,
      base.amount,
      base.currency,
      base.authCode,
      base.cardPan,
      base.transactionStatus,
      base.reasonCode,
    ]);

    const event = provider.verifyWebhook({ ...base, merchantSignature });

    expect(event.outcome).toBe('FAILED');
    expect(event.providerReference).toBe('order-2');
  });

  it('rejects a webhook whose signature does not match', () => {
    const provider = new WayForPayPaymentProvider(config);

    const event = provider.verifyWebhook({
      merchantAccount: config.merchantAccount,
      orderReference: 'order-1-abc',
      amount: '1547.36',
      currency: 'UAH',
      authCode: '123456',
      cardPan: '44****1111',
      transactionStatus: 'Approved',
      reasonCode: '1100',
      merchantSignature: 'tampered',
    });

    expect(event.providerReference).toBe('');
  });

  it('builds the accept acknowledgement with a matching signature', () => {
    const provider = new WayForPayPaymentProvider(config);

    const ack = provider.acknowledgeWebhook('order-1-abc');

    expect(ack.status).toBe('accept');
    expect(ack.orderReference).toBe('order-1-abc');
    expect(ack.signature).toBe(
      md5(config.secretKey, [ack.orderReference, ack.status, ack.time]),
    );
  });

  it('requests a signed REFUND for the captured transaction', async () => {
    const http = vi.fn<HttpFetch>().mockResolvedValue(
      Response.json({ transactionStatus: 'Refunded', reasonCode: 1100 }),
    );
    const provider = new WayForPayPaymentProvider(config, http);

    await provider.refund({ providerReference: 'order-1-abc', amountMinor: 154736 });

    expect(http).toHaveBeenCalledTimes(1);
    const [url, init] = http.mock.calls[0] ?? [];
    expect(url).toBe('https://api.wayforpay.com/api');
    const body = JSON.parse(init?.body as string) as Record<string, unknown>;
    expect(body).toMatchObject({
      transactionType: 'REFUND',
      merchantAccount: config.merchantAccount,
      orderReference: 'order-1-abc',
      amount: 1547.36,
      currency: 'UAH',
      apiVersion: 1,
    });
    expect(body.merchantSignature).toBe(
      md5(config.secretKey, [config.merchantAccount, 'order-1-abc', 1547.36, 'UAH']),
    );
  });

  it('fails when WayForPay declines the refund', async () => {
    const http = vi.fn<HttpFetch>().mockResolvedValue(
      Response.json({ transactionStatus: 'Declined', reasonCode: 1109 }),
    );
    const provider = new WayForPayPaymentProvider(config, http);

    await expect(
      provider.refund({ providerReference: 'order-1-abc', amountMinor: 100 }),
    ).rejects.toThrow(PaymentRefundFailedError);
  });

  it('fails when WayForPay is unreachable', async () => {
    const http = vi.fn<HttpFetch>().mockRejectedValue(new Error('offline'));
    const provider = new WayForPayPaymentProvider(config, http);

    await expect(
      provider.refund({ providerReference: 'order-1-abc', amountMinor: 100 }),
    ).rejects.toThrow(PaymentRefundFailedError);
  });
});
