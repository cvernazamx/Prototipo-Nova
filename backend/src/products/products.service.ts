import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Product, ProductsRepository } from './products.repository';

@Injectable()
export class ProductsService {
  constructor(private readonly repository: ProductsRepository) {}

  list(search?: string, active?: 'true' | 'false'): Promise<Product[]> {
    return this.repository.findAll(search, active === undefined ? undefined : active === 'true');
  }

  async getById(id: string): Promise<Product> {
    const product = await this.repository.findById(id);
    if (!product) throw new NotFoundException('El producto no existe.');
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    try {
      return await this.repository.create(dto);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException({
          statusCode: 409,
          code: 'SKU_DUPLICADO',
          message: `Ya existe un producto con el SKU ${dto.sku.toUpperCase()}.`,
        });
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    try {
      const updated = await this.repository.updateOptimistic(id, dto);
      if (updated) return updated;

      const current = await this.repository.findById(id);
      if (!current) throw new NotFoundException('El producto no existe.');

      throw new ConflictException({
        statusCode: 409,
        code: 'CONFLICTO_DE_VERSION',
        message:
          'Otro usuario modificó este producto mientras lo editabas. Revisa los datos actuales y vuelve a guardar.',
        currentProduct: current,
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException({
          statusCode: 409,
          code: 'SKU_DUPLICADO',
          message: `Ya existe un producto con el SKU ${dto.sku?.toUpperCase()}.`,
        });
      }
      throw error;
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
  }
}
