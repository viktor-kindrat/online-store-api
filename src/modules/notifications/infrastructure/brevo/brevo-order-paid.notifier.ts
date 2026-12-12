import type {
  OrderPaidNotice,
  OrderPaidNotifier,
} from '../../public/order-paid-notifier.port.js';
import type { OrderPaidMail } from '../mails/order-paid.mail.js';
import type {
  BrevoSender,
  BrevoTransactionalEmailClient,
} from './brevo-transactional-email.client.js';

export class BrevoOrderPaidNotifier implements OrderPaidNotifier {
  constructor(
    private readonly client: BrevoTransactionalEmailClient,
    private readonly mail: OrderPaidMail,
    private readonly sender: BrevoSender,
  ) {}

  async sendOrderPaid(notice: OrderPaidNotice): Promise<void> {
    const content = this.mail.render(notice);
    await this.client.sendHtml({
      to: notice.email,
      sender: this.sender,
      subject: content.subject,
      html: String(content.html ?? ''),
      text: content.text ?? '',
    });
  }
}
