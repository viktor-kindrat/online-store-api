import { Inject, Injectable } from '@nestjs/common';
import { TOP_PRODUCTS_DEFAULT_LIMIT } from '../report.constants.js';
import {
  REPORT_READ_PORT,
  type ReportReadPort,
} from '../ports/report-read.port.js';
import {
  resolveReportPeriod,
  type ReportPeriodQuery,
} from '../report-period.js';
import type { TopProductView } from '../results/report-views.js';

export interface TopProductsQuery extends ReportPeriodQuery {
  limit?: number;
}

@Injectable()
export class GetTopProductsUseCase {
  constructor(
    @Inject(REPORT_READ_PORT) private readonly reports: ReportReadPort,
  ) {}

  execute(query: TopProductsQuery): Promise<TopProductView[]> {
    return this.reports.getTopProducts(
      resolveReportPeriod(query),
      query.limit ?? TOP_PRODUCTS_DEFAULT_LIMIT,
    );
  }
}
