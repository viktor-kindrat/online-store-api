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

export interface BrevoSender {
  email: string;
  name: string;
}

export interface BrevoHtmlEmail {
  to: string;
  sender: BrevoSender;
  subject: string;
  html: string;
  text: string;
}

export class BrevoTransactionalEmailClient {
  private readonly logger = new Logger(BrevoTransactionalEmailClient.name);

  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  sendTemplate(email: BrevoTemplateEmail): Promise<void> {
    return this.send({
      to: [{ email: email.to }],
      templateId: email.templateId,
      params: email.params,
    });
  }

  sendHtml(email: BrevoHtmlEmail): Promise<void> {
    return this.send({
      to: [{ email: email.to }],
      sender: email.sender,
      subject: email.subject,
      htmlContent: email.html,
      textContent: email.text,
    });
  }

  private async send(body: Record<string, unknown>): Promise<void> {
    const response = await this.post(body).catch((error: unknown) => {
      throw this.failure(`request failed: ${String(error)}`);
    });
    if (!response.ok) {
      throw this.failure(`HTTP ${response.status}: ${await response.text()}`);
    }
  }

  private post(body: Record<string, unknown>): Promise<Response> {
    return this.fetchFn(BREVO_SEND_EMAIL_URL, {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  private failure(reason: string): EmailDeliveryFailedError {
    this.logger.error(`Brevo rejected a transactional email: ${reason}`);
    return new EmailDeliveryFailedError(reason);
  }
}
