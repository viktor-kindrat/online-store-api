import { Injectable } from '@nestjs/common';
import type { Mailable, MailContent } from '@nestjs/mail';
import type { OrderPaidNotice } from '../../public/order-paid-notifier.port.js';
import { StoreLinks } from '../links/store-links.js';
import {
  formatHryvnias,
  orderPaidContent,
} from '../messages/order-paid.content.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';

@Injectable()
export class OrderPaidMail implements Mailable<OrderPaidNotice> {
  constructor(
    private readonly layout: BrandedEmailLayout,
    private readonly links: StoreLinks,
  ) {}

  render(notice: OrderPaidNotice): MailContent {
    return this.layout.render(
      orderPaidContent({
        orderNumber: notice.orderNumber,
        total: formatHryvnias(notice.totalMinor),
        ordersUrl: this.links.orders,
      }),
    );
  }
}
