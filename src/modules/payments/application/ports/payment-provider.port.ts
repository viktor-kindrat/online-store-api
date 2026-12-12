export const PAYMENT_PROVIDER_FACTORY = 'PAYMENT_PROVIDER_FACTORY';

export interface CreatePaymentRequest {
  orderId: string;
  amountMinor: number;
}

export type PaymentFormFields = Record<
  string,
  string | number | Array<string | number>
>;

export interface PaymentSession {
  providerReference: string;
  redirectUrl: string;
  method?: 'GET' | 'POST';
  formFields?: PaymentFormFields;
}

export interface RefundRequest {
  providerReference: string;
  amountMinor: number;
}

export interface PaymentEvent {
  providerReference: string;
  outcome: 'SUCCEEDED' | 'FAILED';
  amountMinor?: number;
}

export interface StartedPayment {
  providerName: string;
  session: PaymentSession;
}

export interface PaymentProvider {
  readonly name: string;
  createPayment(request: CreatePaymentRequest): Promise<PaymentSession>;
  verifyWebhook(payload: unknown): PaymentEvent;
  acknowledgeWebhook?(providerReference: string): unknown;
  refund(request: RefundRequest): Promise<void>;
}

export interface PaymentProviderFactory {
  create(providerName: string): PaymentProvider;
  startPayment(
    providerName: string,
    request: CreatePaymentRequest,
  ): Promise<StartedPayment>;
}
