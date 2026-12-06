import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { PaginatedResult } from '../../../../shared/application/pagination.js';
import { Roles } from '../../../identity/public/index.js';
import {
  ProductDetailView,
  ProductView,
} from '../../application/results/catalog-views.js';
import { ArchiveProductUseCase } from '../../application/use-cases/archive-product.use-case.js';
import { CreateProductUseCase } from '../../application/use-cases/create-product.use-case.js';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case.js';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case.js';
import { UpdateProductUseCase } from '../../application/use-cases/update-product.use-case.js';
import { CreateProductRequestDto } from './dto/create-product.request.dto.js';
import { ProductQueryDto } from './dto/product-query.dto.js';
import { UpdateProductRequestDto } from './dto/update-product.request.dto.js';

@Roles('ADMIN')
@Controller('admin/products')
export class AdminProductsController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
    private readonly createProduct: CreateProductUseCase,
    private readonly updateProduct: UpdateProductUseCase,
    private readonly archiveProduct: ArchiveProductUseCase,
  ) {}

  @Get()
  list(@Query() query: ProductQueryDto): Promise<PaginatedResult<ProductView>> {
    return this.listProducts.execute(query, { includeAllStatuses: true });
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<ProductDetailView> {
    return this.getProduct.execute(id, { allowAnyStatus: true });
  }

  @Post()
  create(@Body() dto: CreateProductRequestDto): Promise<ProductView> {
    return this.createProduct.execute(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductRequestDto,
  ): Promise<ProductView> {
    return this.updateProduct.execute(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  archive(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.archiveProduct.execute(id);
  }
}
