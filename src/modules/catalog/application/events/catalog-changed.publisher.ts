import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_CHANGED_OBSERVERS,
  type CatalogChangedEvent,
  type CatalogChangedObserver,
} from './catalog-changed.event.js';

@Injectable()
export class CatalogChangedPublisher {
  constructor(
    @Inject(CATALOG_CHANGED_OBSERVERS)
    private readonly observers: CatalogChangedObserver[],
  ) {}

  async publish(event: CatalogChangedEvent): Promise<void> {
    for (const observer of this.observers) {
      await observer.handle(event);
    }
  }
}
