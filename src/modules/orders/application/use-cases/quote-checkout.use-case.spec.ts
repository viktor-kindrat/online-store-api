import { describe, expect, it, vi } from 'vitest';
import type { CartReader } from '../../../cart/public/cart-access.port.js';
import type {
  CatalogProductSnapshot,
  CatalogReader,
} from '../../../catalog/public/catalog-reader.port.js';
import type { InventoryPort } from '../../../inventory/public/inventory.port.js';
import type { PromotionsPort } from '../../../promotions/public/promotions.port.js';
import {
  DeliveryMethod,
  type DeliveryMethodCode,
} from '../../domain/delivery-method.js';
import { DeliveryMethodUnavailableError } from '../../domain/errors/delivery-method-unavailable.error.js';
import { ProductUnavailableError } from '../../domain/errors/product-unavailable.error.js';
import type { DeliveryMethodRepository } from '../ports/delivery-method.repository.port.js';
import { DeliveryFeeResolver } from '../services/delivery-fee.resolver.js';
import { QuoteCheckoutUseCase } from './quote-checkout.use-case.js';

const COAT: CatalogProductSnapshot = {
  id: 'coat',
  name: 'Пальто',
  priceMinor: 125_000,
  maxPerOrder: 5,
  primaryImageUrl: null,
};
const SCARF: CatalogProductSnapshot = {
  id: 'scarf',
  name: 'Шарф',
  priceMinor: 30_000,
  maxPerOrder: 5,
  primaryImageUrl: null,
};

function setup(products: CatalogProductSnapshot[] = [COAT, SCARF]) {
  const cartReader: CartReader = {
    getItems: () =>
      Promise.resolve([
        { productId: 'coat', quantity: 2 },
        { productId: 'scarf', quantity: 1 },
      ]),
  };
  const catalog: CatalogReader = {
    getActiveProduct: (id) =>
      Promise.resolve(products.find((product) => product.id === id) ?? null),
  };
  const inventory = {
    getAvailable: vi.fn<InventoryPort['getAvailable']>().mockResolvedValue(10),
  } as unknown as InventoryPort;
  const evaluate = vi
    .fn<PromotionsPort['evaluate']>()
    .mockImplementation((_code, subtotalMinor) =>
      Promise.resolve({ promotionId: 'promo', discountMinor: subtotalMinor / 10 }),
    );
  const promotions = { evaluate } as unknown as PromotionsPort;
  const methods = new Map<DeliveryMethodCode, DeliveryMethod>([
    ['COURIER', new DeliveryMethod('COURIER', 'Кур’єр', 7_500, 1)],
  ]);
  const repository = {
    findByCode: (code: DeliveryMethodCode) => Promise.resolve(methods.get(code) ?? null),
  } as unknown as DeliveryMethodRepository;
  const useCase = new QuoteCheckoutUseCase(
    cartReader,
    catalog,
    inventory,
    promotions,
    new DeliveryFeeResolver(repository),
  );
  return { useCase, evaluate };
}

describe('QuoteCheckoutUseCase', () => {
  it('prices the cart with the promo discount and the delivery fee set by the admin', async () => {
    const { useCase, evaluate } = setup();

    const quote = await useCase.execute({
      customerId: 'customer-1',
      deliveryMethod: 'COURIER',
      promoCode: 'WINTER10',
    });

    expect(evaluate).toHaveBeenCalledWith('WINTER10', 280_000);
    expect(quote).toMatchObject({
      subtotalMinor: 280_000,
      discountMinor: 28_000,
      deliveryFeeMinor: 7_500,
      totalMinor: 259_500,
    });
    expect(quote.items.map((item) => item.lineTotalMinor)).toEqual([250_000, 30_000]);
  });

  it('skips the promotion when no code is given', async () => {
    const { useCase, evaluate } = setup();

    const quote = await useCase.execute({ customerId: 'customer-1', deliveryMethod: 'COURIER' });

    expect(evaluate).not.toHaveBeenCalled();
    expect(quote.totalMinor).toBe(287_500);
  });

  it('refuses a delivery method the store does not offer', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ customerId: 'customer-1', deliveryMethod: 'PICKUP' }),
    ).rejects.toBeInstanceOf(DeliveryMethodUnavailableError);
  });

  it('refuses a cart with a product that is no longer sold', async () => {
    const { useCase } = setup([COAT]);

    await expect(
      useCase.execute({ customerId: 'customer-1', deliveryMethod: 'COURIER' }),
    ).rejects.toBeInstanceOf(ProductUnavailableError);
  });
});
