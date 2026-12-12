import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { DELIVERY_FEE_LIMITS } from '../../../domain/delivery-method.js';

export class UpdateDeliveryMethodRequestDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(DELIVERY_FEE_LIMITS.MIN_MINOR)
  @Max(DELIVERY_FEE_LIMITS.MAX_MINOR)
  feeMinor?: number;
}
