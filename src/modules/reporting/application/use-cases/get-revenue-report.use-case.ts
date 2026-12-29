import { Inject, Injectable } from '@nestjs/common';
import {
  REPORT_READ_PORT,
  type ReportReadPort,
} from '../ports/report-read.port.js';
import {
  resolveReportPeriod,
  type ReportPeriodQuery,
} from '../report-period.js';
import type { RevenueReportView } from '../results/report-views.js';

@Injectable()
export class GetRevenueReportUseCase {
  constructor(
    @Inject(REPORT_READ_PORT) private readonly reports: ReportReadPort,
  ) {}

  async execute(query: ReportPeriodQuery): Promise<RevenueReportView> {
    const period = resolveReportPeriod(query);
    const totals = await this.reports.getRevenue(period);
    return {
      from: period.from.toISOString(),
      to: period.to.toISOString(),
      itemsMinor: totals.itemsMinor,
      discountMinor: totals.discountMinor,
      deliveryMinor: totals.deliveryMinor,
      totalMinor: totals.totalMinor,
      orderCount: totals.orderCount,
    };
  }
}
