import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import {
  DELIVERY_METHOD_CODES,
  type DeliveryMethodCode,
} from '../../../domain/delivery-method.js';
import { ShippingAddressDto } from './shipping-address.dto.js';

export class PlaceOrderRequestDto {
  @IsIn([...DELIVERY_METHOD_CODES])
  deliveryMethod!: DeliveryMethodCode;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto = {};

  @IsOptional()
  @IsString()
  @MaxLength(50)
  promoCode?: string;
}
