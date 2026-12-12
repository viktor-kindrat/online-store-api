import type {
  DeliveryMethod,
  DeliveryMethodCode,
} from '../../domain/delivery-method.js';

export class DeliveryMethodView {
  code: DeliveryMethodCode;
  name: string;
  feeMinor: number;
}

export function toDeliveryMethodView(method: DeliveryMethod): DeliveryMethodView {
  return { code: method.code, name: method.name, feeMinor: method.feeMinor };
}
