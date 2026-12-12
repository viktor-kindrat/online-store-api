import { Logger } from '@nestjs/common';
import { EmailDeliveryFailedError } from '../email-delivery-failed.error.js';

const BREVO_SEND_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 10_000;

export type BrevoTemplateParams = Readonly<Record<string, string | number>>;

export interface BrevoTemplateEmail {
  to: string;
  templateId: number;
  params: BrevoTemplateParams;
}

export class BrevoTransactionalEmailClient {
  private readonly logger = new Logger(BrevoTransactionalEmailClient.name);

  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async sendTemplate(email: BrevoTemplateEmail): Promise<void> {
    const response = await this.post(email).catch((error: unknown) => {
      throw this.failure(`request failed: ${String(error)}`);
    });
    if (!response.ok) {
      throw this.failure(`HTTP ${response.status}: ${await response.text()}`);
    }
  }

  private post(email: BrevoTemplateEmail): Promise<Response> {
    return this.fetchFn(BREVO_SEND_EMAIL_URL, {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        to: [{ email: email.to }],
        templateId: email.templateId,
        params: email.params,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  private failure(reason: string): EmailDeliveryFailedError {
    this.logger.error(`Brevo rejected a transactional email: ${reason}`);
    return new EmailDeliveryFailedError(reason);
  }
}
