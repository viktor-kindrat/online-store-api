import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../infrastructure/config/env.schema.js';
import type {
  CreatePaymentRequest,
  PaymentProvider,
  PaymentProviderFactory,
  StartedPayment,
} from '../../application/ports/payment-provider.port.js';
import { UnknownPaymentProviderError } from '../../domain/errors/unknown-payment-provider.error.js';
import { MockPaymentProviderCreator } from './mock-payment-provider.creator.js';
import { PaymentProviderCreator } from './payment-provider.creator.js';
import { WayForPayProviderCreator } from './wayforpay-payment-provider.creator.js';

@Injectable()
export class DefaultPaymentProviderFactory implements PaymentProviderFactory {
  private readonly creators = new Map<string, PaymentProviderCreator>();

  constructor(private readonly config: ConfigService<Env, true>) {
    const merchantAccount = this.setting('WAYFORPAY_MERCHANT_ACCOUNT');
    const secretKey = this.setting('WAYFORPAY_SECRET_KEY');
    const merchantDomainName = this.setting('WAYFORPAY_DOMAIN');
    if (merchantAccount && secretKey && merchantDomainName) {
      this.creators.set(
        'wayforpay',
        new WayForPayProviderCreator({
          merchantAccount,
          secretKey,
          merchantDomainName,
          serviceUrl: `${this.config.get('PUBLIC_API_URL', {
            infer: true,
          })}/api/v1/webhooks/payments/wayforpay`,
          returnUrl: `${this.config.get('WEB_PUBLIC_URL', { infer: true })}/orders`,
        }),
      );
    }

    if (this.config.get('NODE_ENV', { infer: true }) !== 'production') {
      const mockCreator = new MockPaymentProviderCreator();
      this.creators.set('mock', mockCreator);
      this.creators.set('sandbox', mockCreator);
    }
  }

  create(providerName: string): PaymentProvider {
    return this.creatorFor(providerName).createProvider();
  }

  startPayment(
    providerName: string,
    request: CreatePaymentRequest,
  ): Promise<StartedPayment> {
    return this.creatorFor(providerName).startPayment(request);
  }

  private creatorFor(providerName: string): PaymentProviderCreator {
    const creator = this.creators.get(providerName);
    if (!creator) {
      throw new UnknownPaymentProviderError();
    }
    return creator;
  }

  private setting(
    key: 'WAYFORPAY_MERCHANT_ACCOUNT' | 'WAYFORPAY_SECRET_KEY' | 'WAYFORPAY_DOMAIN',
  ): string {
    return this.config.get(key, { infer: true })?.trim() ?? '';
  }
}
