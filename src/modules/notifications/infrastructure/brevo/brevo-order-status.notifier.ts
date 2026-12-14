import type {
  OrderStatusNotice,
  OrderStatusNotifier,
} from '../../public/order-status-notifier.port.js';
import type { OrderStatusMail } from '../mails/order-status.mail.js';
import type {
  BrevoSender,
  BrevoTransactionalEmailClient,
} from './brevo-transactional-email.client.js';

export class BrevoOrderStatusNotifier implements OrderStatusNotifier {
  constructor(
    private readonly client: BrevoTransactionalEmailClient,
    private readonly mail: OrderStatusMail,
    private readonly sender: BrevoSender,
  ) {}

  async sendOrderStatus(notice: OrderStatusNotice): Promise<void> {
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
