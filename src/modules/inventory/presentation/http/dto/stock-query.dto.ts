import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsUUID } from 'class-validator';
import { PAGINATION_DEFAULTS } from '../../../../../shared/presentation/pagination-query.dto.js';

export class StockQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value) ? value : [value],
  )
  @IsArray()
  @ArrayMaxSize(PAGINATION_DEFAULTS.MAX_LIMIT)
  @IsUUID('all', { each: true })
  productId?: string[];
}
