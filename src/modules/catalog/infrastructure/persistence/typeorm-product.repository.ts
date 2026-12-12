import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { containsPattern } from '../../../../shared/infrastructure/like-pattern.js';
import type { Product } from '../../domain/entities/product.js';
import type {
  ProductListFilter,
  ProductListPage,
  ProductRepository,
} from '../../application/ports/product.repository.port.js';
import { ProductOrmEntity } from './product.orm-entity.js';
import { toProductDomain, toProductOrm } from './product.mapper.js';

const NAME_COLLATION = 'uk-x-icu';

@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repository: Repository<ProductOrmEntity>,
  ) {}

  async findById(id: string): Promise<Product | null> {
    const row = await this.repository.findOne({ where: { id } });
    return row ? toProductDomain(row) : null;
  }

  async list(filter: ProductListFilter): Promise<ProductListPage> {
    const query = this.repository.createQueryBuilder('product');
    if (filter.status) {
      query.andWhere('product.status = :status', { status: filter.status });
    }
    if (filter.categoryId) {
      query.andWhere('product.categoryId = :categoryId', {
        categoryId: filter.categoryId,
      });
    }
    if (filter.search) {
      query.andWhere('product.name ILIKE :search', {
        search: containsPattern(filter.search),
      });
    }
    const direction = filter.sortOrder === 'desc' ? 'DESC' : 'ASC';
    if (filter.sortBy === 'price') {
      query.orderBy('product.priceMinor', direction);
    } else {
      query.orderBy(`product.name COLLATE "${NAME_COLLATION}"`, direction);
    }
    query.addOrderBy('product.id', 'ASC');
    const [rows, total] = await query
      .offset((filter.page - 1) * filter.limit)
      .limit(filter.limit)
      .getManyAndCount();
    return { items: rows.map(toProductDomain), total };
  }

  async save(product: Product): Promise<void> {
    await this.repository.save(toProductOrm(product));
  }
}
