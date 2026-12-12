import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type {
  CreatePaymentRequest,
  PaymentEvent,
  PaymentFormFields,
  PaymentProvider,
  PaymentSession,
  RefundRequest,
} from '../../application/ports/payment-provider.port.js';
import { PaymentRefundFailedError } from '../../domain/errors/payment-refund-failed.error.js';

export interface WayForPayConfig {
  merchantAccount: string;
  secretKey: string;
  merchantDomainName: string;
  serviceUrl: string;
  returnUrl: string;
}

interface WayForPayWebhookPayload {
  merchantAccount: string;
  orderReference: string;
  amount: string;
  currency: string;
  authCode: string;
  cardPan: string;
  transactionStatus: string;
  reasonCode: string;
  merchantSignature: string;
}

const WAYFORPAY_ENDPOINT = 'https://secure.wayforpay.com/pay';
const WAYFORPAY_API_ENDPOINT = 'https://api.wayforpay.com/api';
const WAYFORPAY_API_VERSION = 1;
const CURRENCY = 'UAH';
const REFUND_COMMENT = 'Order cancelled by customer';
const REFUND_ACCEPTED_STATUSES = new Set([
  'Refunded',
  'Voided',
  'RefundInProcessing',
]);

export type HttpFetch = typeof fetch;

function asString(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return '';
}

export class WayForPayPaymentProvider implements PaymentProvider {
  readonly name = 'wayforpay';

  constructor(
    private readonly config: WayForPayConfig,
    private readonly http: HttpFetch = fetch,
  ) {}

  createPayment(request: CreatePaymentRequest): Promise<PaymentSession> {
    const orderReference = `${request.orderId}-${randomUUID()}`;
    const orderDate = Math.floor(Date.now() / 1000);
    const amount = this.toAmount(request.amountMinor);
    const productName = [`Order ${request.orderId}`];
    const productCount = [1];
    const productPrice = [amount];
    const merchantSignature = this.sign([
      this.config.merchantAccount,
      this.config.merchantDomainName,
      orderReference,
      orderDate,
      amount,
      CURRENCY,
      productName[0] ?? '',
      productCount[0] ?? 0,
      productPrice[0] ?? 0,
    ]);
    const formFields: PaymentFormFields = {
      merchantAccount: this.config.merchantAccount,
      merchantDomainName: this.config.merchantDomainName,
      merchantSignature,
      orderReference,
      orderDate,
      amount,
      currency: CURRENCY,
      productName,
      productCount,
      productPrice,
      serviceUrl: this.config.serviceUrl,
      returnUrl: this.config.returnUrl,
    };
    return Promise.resolve({
      providerReference: orderReference,
      redirectUrl: WAYFORPAY_ENDPOINT,
      method: 'POST',
      formFields,
    });
  }

  async refund(request: RefundRequest): Promise<void> {
    const amount = this.toAmount(request.amountMinor);
    const body = {
      transactionType: 'REFUND',
      merchantAccount: this.config.merchantAccount,
      orderReference: request.providerReference,
      amount,
      currency: CURRENCY,
      comment: REFUND_COMMENT,
      merchantSignature: this.sign([
        this.config.merchantAccount,
        request.providerReference,
        amount,
        CURRENCY,
      ]),
      apiVersion: WAYFORPAY_API_VERSION,
    };
    const response = await this.http(WAYFORPAY_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!response?.ok) {
      throw new PaymentRefundFailedError();
    }
    const result: unknown = await response.json().catch(() => null);
    const transactionStatus =
      typeof result === 'object' && result !== null
        ? asString((result as Record<string, unknown>).transactionStatus)
        : '';
    if (!REFUND_ACCEPTED_STATUSES.has(transactionStatus)) {
      throw new PaymentRefundFailedError();
    }
  }

  verifyWebhook(payload: unknown): PaymentEvent {
    const body = this.parse(payload);
    const expected = this.sign([
      body.merchantAccount,
      body.orderReference,
      body.amount,
      body.currency,
      body.authCode,
      body.cardPan,
      body.transactionStatus,
      body.reasonCode,
    ]);
    if (
      !this.signaturesMatch(expected, body.merchantSignature) ||
      body.merchantAccount !== this.config.merchantAccount
    ) {
      return { providerReference: '', outcome: 'FAILED' };
    }
    const amountMinor = this.toMinor(body.amount);
    const approved =
      body.transactionStatus === 'Approved' &&
      body.currency === CURRENCY &&
      amountMinor !== null;
    if (!approved) {
      return { providerReference: body.orderReference, outcome: 'FAILED' };
    }
    return {
      providerReference: body.orderReference,
      outcome: 'SUCCEEDED',
      amountMinor,
    };
  }

  acknowledgeWebhook(providerReference: string): {
    orderReference: string;
    status: string;
    time: number;
    signature: string;
  } {
    const status = 'accept';
    const time = Math.floor(Date.now() / 1000);
    const signature = this.sign([providerReference, status, time]);
    return { orderReference: providerReference, status, time, signature };
  }

  private parse(payload: unknown): WayForPayWebhookPayload {
    const source =
      typeof payload === 'object' && payload !== null
        ? (payload as Record<string, unknown>)
        : {};
    return {
      merchantAccount: asString(source.merchantAccount),
      orderReference: asString(source.orderReference),
      amount: asString(source.amount),
      currency: asString(source.currency),
      authCode: asString(source.authCode),
      cardPan: asString(source.cardPan),
      transactionStatus: asString(source.transactionStatus),
      reasonCode: asString(source.reasonCode),
      merchantSignature: asString(source.merchantSignature),
    };
  }

  private signaturesMatch(expected: string, received: string): boolean {
    const expectedBytes = Buffer.from(expected, 'utf8');
    const receivedBytes = Buffer.from(received, 'utf8');
    return (
      expectedBytes.length === receivedBytes.length &&
      timingSafeEqual(expectedBytes, receivedBytes)
    );
  }

  private toMinor(amount: string): number | null {
    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
      return null;
    }
    return Math.round(Number(amount) * 100);
  }

  private toAmount(amountMinor: number): number {
    return Number((amountMinor / 100).toFixed(2));
  }

  private sign(parts: ReadonlyArray<string | number>): string {
    return createHmac('md5', this.config.secretKey)
      .update(parts.join(';'))
      .digest('hex');
  }
}
