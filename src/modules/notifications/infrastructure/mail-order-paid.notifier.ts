import type { Mailer } from '@nestjs/mail';
import type {
  OrderPaidNotice,
  OrderPaidNotifier,
} from '../public/order-paid-notifier.port.js';
import { OrderPaidMail } from './mails/order-paid.mail.js';

export class MailOrderPaidNotifier implements OrderPaidNotifier {
  constructor(private readonly mailer: Mailer) {}

  async sendOrderPaid(notice: OrderPaidNotice): Promise<void> {
    await this.mailer.send(OrderPaidMail, { to: notice.email, data: notice });
  }
}
