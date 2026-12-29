export const REPORT_READ_PORT = 'REPORT_READ_PORT';

export interface ReportPeriod {
  from: Date;
  to: Date;
}

export interface RevenueTotals {
  itemsMinor: number;
  discountMinor: number;
  deliveryMinor: number;
  totalMinor: number;
  orderCount: number;
}

export interface SalesByCategoryRow {
  categoryId: string;
  categoryName: string;
  unitsSold: number;
  revenueMinor: number;
}

export interface TopProductRow {
  productId: string;
  productName: string;
  unitsSold: number;
  revenueMinor: number;
}

export interface ReportReadPort {
  getRevenue(period: ReportPeriod): Promise<RevenueTotals>;
  getSalesByCategory(period: ReportPeriod): Promise<SalesByCategoryRow[]>;
  getTopProducts(period: ReportPeriod, limit: number): Promise<TopProductRow[]>;
}
