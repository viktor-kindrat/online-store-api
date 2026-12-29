import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SOLD_ORDER_STATUSES } from '../application/report.constants.js';
import type {
  ReportPeriod,
  ReportReadPort,
  RevenueTotals,
  SalesByCategoryRow,
  TopProductRow,
} from '../application/ports/report-read.port.js';

interface RevenueQueryRow {
  itemsMinor: string;
  discountMinor: string;
  deliveryMinor: string;
  totalMinor: string;
  orderCount: string;
}

interface SalesByCategoryQueryRow {
  categoryId: string;
  categoryName: string;
  unitsSold: string;
  revenueMinor: string;
}

interface TopProductQueryRow {
  productId: string;
  productName: string;
  unitsSold: string;
  revenueMinor: string;
}

@Injectable()
export class TypeOrmReportRepository implements ReportReadPort {
  constructor(private readonly dataSource: DataSource) {}

  async getRevenue(period: ReportPeriod): Promise<RevenueTotals> {
    const rows = (await this.dataSource.query(
      `SELECT COALESCE(SUM(o."subtotalMinor"::bigint), 0) AS "itemsMinor",
              COALESCE(SUM(o."discountMinor"::bigint), 0) AS "discountMinor",
              COALESCE(SUM(o."deliveryFeeMinor"::bigint), 0) AS "deliveryMinor",
              COALESCE(SUM(o."totalMinor"::bigint), 0) AS "totalMinor",
              COUNT(*) AS "orderCount"
       FROM orders o
       WHERE o.status = ANY($1)
         AND o."paidAt" >= $2
         AND o."paidAt" <= $3`,
      [[...SOLD_ORDER_STATUSES], period.from, period.to],
    )) as RevenueQueryRow[];
    const row = rows[0];
    return {
      itemsMinor: Number(row?.itemsMinor ?? 0),
      discountMinor: Number(row?.discountMinor ?? 0),
      deliveryMinor: Number(row?.deliveryMinor ?? 0),
      totalMinor: Number(row?.totalMinor ?? 0),
      orderCount: Number(row?.orderCount ?? 0),
    };
  }

  async getSalesByCategory(period: ReportPeriod): Promise<SalesByCategoryRow[]> {
    const rows = (await this.dataSource.query(
      `SELECT c.id AS "categoryId",
              c.name AS "categoryName",
              COALESCE(SUM(oi.quantity::bigint), 0) AS "unitsSold",
              COALESCE(SUM(oi.quantity::bigint * oi."unitPriceMinor"), 0) AS "revenueMinor"
       FROM order_items oi
       JOIN orders o ON o.id = oi."orderId"
       JOIN products p ON p.id = oi."productId"
       JOIN categories c ON c.id = p."categoryId"
       WHERE o.status = ANY($1)
         AND o."paidAt" >= $2
         AND o."paidAt" <= $3
       GROUP BY c.id, c.name
       ORDER BY "revenueMinor" DESC`,
      [[...SOLD_ORDER_STATUSES], period.from, period.to],
    )) as SalesByCategoryQueryRow[];
    return rows.map((row) => ({
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      unitsSold: Number(row.unitsSold),
      revenueMinor: Number(row.revenueMinor),
    }));
  }

  async getTopProducts(
    period: ReportPeriod,
    limit: number,
  ): Promise<TopProductRow[]> {
    const rows = (await this.dataSource.query(
      `SELECT oi."productId" AS "productId",
              oi."productName" AS "productName",
              COALESCE(SUM(oi.quantity::bigint), 0) AS "unitsSold",
              COALESCE(SUM(oi.quantity::bigint * oi."unitPriceMinor"), 0) AS "revenueMinor"
       FROM order_items oi
       JOIN orders o ON o.id = oi."orderId"
       WHERE o.status = ANY($1)
         AND o."paidAt" >= $2
         AND o."paidAt" <= $3
       GROUP BY oi."productId", oi."productName"
       ORDER BY "unitsSold" DESC
       LIMIT $4`,
      [[...SOLD_ORDER_STATUSES], period.from, period.to, limit],
    )) as TopProductQueryRow[];
    return rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      unitsSold: Number(row.unitsSold),
      revenueMinor: Number(row.revenueMinor),
    }));
  }
}
