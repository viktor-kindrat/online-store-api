import type {
  CreatePaymentRequest,
  PaymentProvider,
  StartedPayment,
} from '../../application/ports/payment-provider.port.js';
import { PaymentSessionRejectedError } from '../../domain/errors/payment-session-rejected.error.js';

export abstract class PaymentProviderCreator {
  abstract createProvider(): PaymentProvider;

  async startPayment(request: CreatePaymentRequest): Promise<StartedPayment> {
    const provider = this.createProvider();
    const session = await provider.createPayment(request);
    if (!session.providerReference || !session.redirectUrl) {
      throw new PaymentSessionRejectedError();
    }
    return { providerName: provider.name, session };
  }
}
