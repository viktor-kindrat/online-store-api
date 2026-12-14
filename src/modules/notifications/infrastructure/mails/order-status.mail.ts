import { Injectable } from '@nestjs/common';
import type { Mailable, MailContent } from '@nestjs/mail';
import type { OrderStatusNotice } from '../../public/order-status-notifier.port.js';
import { StoreLinks } from '../links/store-links.js';
import { formatHryvnias } from '../messages/order-lines.content.js';
import { orderStatusContent } from '../messages/order-status.content.js';
import { BrandedEmailLayout } from '../templates/branded-email.layout.js';

@Injectable()
export class OrderStatusMail implements Mailable<OrderStatusNotice> {
  constructor(
    private readonly layout: BrandedEmailLayout,
    private readonly links: StoreLinks,
  ) {}

  render(notice: OrderStatusNotice): MailContent {
    return this.layout.render(
      orderStatusContent({
        orderNumber: notice.orderNumber,
        status: notice.status,
        ordersUrl: this.links.orders,
        lines: notice.lines,
        totalMinor: notice.totalMinor,
        refund: notice.refundedMinor
          ? formatHryvnias(notice.refundedMinor)
          : null,
      }),
    );
  }
}
