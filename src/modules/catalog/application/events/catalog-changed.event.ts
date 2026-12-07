export interface CatalogChangedEvent {
  kind: 'product' | 'category';
}

export const CATALOG_CHANGED_OBSERVERS = 'CATALOG_CHANGED_OBSERVERS';

export interface CatalogChangedObserver {
  handle(event: CatalogChangedEvent): Promise<void> | void;
}
