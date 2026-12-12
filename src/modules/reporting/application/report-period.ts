import type { ReportPeriod } from './ports/report-read.port.js';

export interface ReportPeriodQuery {
  from?: string;
  to?: string;
}

export function resolveReportPeriod(
  query: ReportPeriodQuery,
  now: Date = new Date(),
): ReportPeriod {
  return {
    from: query.from ? new Date(query.from) : new Date(0),
    to: query.to ? new Date(query.to) : now,
  };
}
