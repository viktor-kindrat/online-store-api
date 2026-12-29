import type { Order } from '../../domain/entities/order.js';
import type { DeliveryMethodCode } from '../../domain/delivery-method.js';
import type { OrderStatus } from '../../domain/order-status.js';
import type { ShippingAddress } from '../../domain/shipping-address.js';
import type { OrderMediaUrlNormalizer } from '../services/order-media-url.normalizer.js';

export class OrderItemView {
  productId: string;
  productName: string;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  imageUrl: string | null;
}

export class OrderView {
  id: string;
  number: string;
  status: OrderStatus;
  cancellable: boolean;
  subtotalMinor: number;
  discountMinor: number;
  deliveryMethod: DeliveryMethodCode;
  deliveryFeeMinor: number;
  totalMinor: number;
  shippingAddress: ShippingAddress;
  promotionId: string | null;
  items: OrderItemView[];
  createdAt: string;
}

export function toOrderView(
  order: Order,
  media: OrderMediaUrlNormalizer,
): OrderView {
  return {
    id: order.id,
    number: order.number.toString(),
    status: order.status,
    cancellable: order.canBeCancelled(),
    subtotalMinor: order.subtotalMinor,
    discountMinor: order.discountMinor,
    deliveryMethod: order.deliveryMethod,
    deliveryFeeMinor: order.deliveryFeeMinor,
    totalMinor: order.totalMinor,
    shippingAddress: order.shippingAddress,
    promotionId: order.promotionId,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitPriceMinor: item.unitPriceMinor,
      quantity: item.quantity,
      lineTotalMinor: item.lineTotalMinor,
      imageUrl: media.resolve(item.imageUrl),
    })),
    createdAt: order.createdAt.toISOString(),
  };
}
