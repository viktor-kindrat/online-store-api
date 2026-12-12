import type {
  DeliveryMethod,
  DeliveryMethodCode,
} from '../../domain/delivery-method.js';

export const DELIVERY_METHOD_REPOSITORY = 'DELIVERY_METHOD_REPOSITORY';

export interface DeliveryMethodRepository {
  listAll(): Promise<DeliveryMethod[]>;
  findByCode(code: DeliveryMethodCode): Promise<DeliveryMethod | null>;
  save(method: DeliveryMethod): Promise<void>;
}
