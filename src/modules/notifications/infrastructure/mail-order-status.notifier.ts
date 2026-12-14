import type { Mailer } from '@nestjs/mail';
import type {
  OrderStatusNotice,
  OrderStatusNotifier,
} from '../public/order-status-notifier.port.js';
import { OrderStatusMail } from './mails/order-status.mail.js';

export class MailOrderStatusNotifier implements OrderStatusNotifier {
  constructor(private readonly mailer: Mailer) {}

  async sendOrderStatus(notice: OrderStatusNotice): Promise<void> {
    await this.mailer.send(OrderStatusMail, { to: notice.email, data: notice });
  }
}
