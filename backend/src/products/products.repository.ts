import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: string;
  stock: number;
  version: number;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  version: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const COLUMNS =
  'id, sku, name, description, price, stock, version, active, created_at, updated_at';

const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  sku: row.sku,
  name: row.name,
  description: row.description,
  price: Number(row.price),
  stock: row.stock,
  version: row.version,
  active: row.active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

@Injectable()
export class ProductsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(search?: string, active?: boolean): Promise<Product[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search?.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`);
    }

    if (active !== undefined) {
      params.push(active);
      conditions.push(`active = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.db.query<ProductRow>(
      `SELECT ${COLUMNS} FROM products ${where} ORDER BY active DESC, name ASC LIMIT 200`,
      params,
    );
    return result.rows.map(toProduct);
  }

  async findById(id: string): Promise<Product | null> {
    const result = await this.db.query<ProductRow>(
      `SELECT ${COLUMNS} FROM products WHERE id = $1`,
      [id],
    );
    return result.rows[0] ? toProduct(result.rows[0]) : null;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const result = await this.db.query<ProductRow>(
      `INSERT INTO products (sku, name, description, price, stock)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [dto.sku.trim().toUpperCase(), dto.name.trim(), dto.description?.trim() ?? '', dto.price, dto.stock],
    );
    return toProduct(result.rows[0]);
  }

  async updateOptimistic(id: string, dto: UpdateProductDto): Promise<Product | null> {
    const result = await this.db.query<ProductRow>(
      `UPDATE products SET
         sku = COALESCE($3, sku),
         name = COALESCE($4, name),
         description = COALESCE($5, description),
         price = COALESCE($6, price),
         stock = COALESCE($7, stock),
         active = COALESCE($8, active),
         version = version + 1,
         updated_at = now()
       WHERE id = $1 AND version = $2
       RETURNING ${COLUMNS}`,
      [
        id,
        dto.version,
        dto.sku ? dto.sku.trim().toUpperCase() : null,
        dto.name?.trim() ?? null,
        dto.description?.trim() ?? null,
        dto.price ?? null,
        dto.stock ?? null,
        dto.active ?? null,
      ],
    );
    return result.rows[0] ? toProduct(result.rows[0]) : null;
  }
}
