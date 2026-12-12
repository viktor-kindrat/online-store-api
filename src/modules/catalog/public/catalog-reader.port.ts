export const CATALOG_READER = 'CATALOG_READER';

export interface CatalogProductSnapshot {
  id: string;
  name: string;
  priceMinor: number;
  maxPerOrder: number;
  primaryImageUrl: string | null;
}

export interface CatalogReader {
  getActiveProduct(productId: string): Promise<CatalogProductSnapshot | null>;
}
