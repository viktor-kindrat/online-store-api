import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SOLD_ORDER_STATUSES } from '../application/report.constants.js';
import type {
  ReportReadPort,
  RevenueTotals,
  SalesByCategoryRow,
  TopProductRow,
} from '../application/ports/report-read.port.js';

interface RevenueQueryRow {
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

  async getRevenue(from: Date, to: Date): Promise<RevenueTotals> {
    const rows = (await this.dataSource.query(
      `SELECT COALESCE(SUM(o."totalMinor"::bigint), 0) AS "totalMinor",
              COUNT(*) AS "orderCount"
       FROM orders o
       WHERE o.status = ANY($1)
         AND o."createdAt" >= $2
         AND o."createdAt" <= $3`,
      [[...SOLD_ORDER_STATUSES], from, to],
    )) as RevenueQueryRow[];
    const row = rows[0];
    return {
      totalMinor: Number(row?.totalMinor ?? 0),
      orderCount: Number(row?.orderCount ?? 0),
    };
  }

  async getSalesByCategory(): Promise<SalesByCategoryRow[]> {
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
       GROUP BY c.id, c.name
       ORDER BY "revenueMinor" DESC`,
      [[...SOLD_ORDER_STATUSES]],
    )) as SalesByCategoryQueryRow[];
    return rows.map((row) => ({
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      unitsSold: Number(row.unitsSold),
      revenueMinor: Number(row.revenueMinor),
    }));
  }

  async getTopProducts(limit: number): Promise<TopProductRow[]> {
    const rows = (await this.dataSource.query(
      `SELECT oi."productId" AS "productId",
              oi."productName" AS "productName",
              COALESCE(SUM(oi.quantity::bigint), 0) AS "unitsSold",
              COALESCE(SUM(oi.quantity::bigint * oi."unitPriceMinor"), 0) AS "revenueMinor"
       FROM order_items oi
       JOIN orders o ON o.id = oi."orderId"
       WHERE o.status = ANY($1)
       GROUP BY oi."productId", oi."productName"
       ORDER BY "unitsSold" DESC
       LIMIT $2`,
      [[...SOLD_ORDER_STATUSES], limit],
    )) as TopProductQueryRow[];
    return rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      unitsSold: Number(row.unitsSold),
      revenueMinor: Number(row.revenueMinor),
    }));
  }
}
