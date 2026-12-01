import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { DatabaseService } from '../database/database.service';

interface LockedProductRow {
  id: string;
  name: string;
  price: string;
  stock: number;
}

interface SaleRow {
  id: string;
  customer_name: string;
  total: string;
  status: string;
  created_at: Date;
  seller_id: string;
  seller_username: string;
  seller_full_name: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
  }>;
}

export interface SaleItemInput {
  productId: string;
  quantity: number;
}

export interface Sale {
  id: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: Date;
  seller: { id: string; username: string; fullName: string };
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
}

@Injectable()
export class SalesRepository {
  constructor(private readonly db: DatabaseService) {}

  async createSale(
    seller: AuthUser,
    customerName: string,
    items: SaleItemInput[],
  ): Promise<Sale> {
    return this.db.withTransaction(async (client) => {
      const ids = items.map((item) => item.productId);

      // Bloquea todas las filas en un orden determinista para evitar deadlocks.
      const locked = await client.query<LockedProductRow>(
        `SELECT id, name, price, stock
         FROM products
         WHERE id = ANY($1::uuid[]) AND active = true
         ORDER BY id
         FOR UPDATE`,
        [ids],
      );

      const byId = new Map(locked.rows.map((row) => [row.id, row]));
      const missing = ids.filter((id) => !byId.has(id));
      if (missing.length > 0) {
        throw new BadRequestException({
          statusCode: 400,
          code: 'PRODUCTO_NO_DISPONIBLE',
          message: 'Uno o más productos no existen o están inactivos.',
          productIds: missing,
        });
      }

      const insufficient = items
        .map((item) => {
          const product = byId.get(item.productId)!;
          return {
            productId: product.id,
            productName: product.name,
            requested: item.quantity,
            available: product.stock,
          };
        })
        .filter((item) => item.requested > item.available);

      if (insufficient.length > 0) {
        const first = insufficient[0];
        throw new ConflictException({
          statusCode: 409,
          code: 'STOCK_INSUFICIENTE',
          message: `Stock insuficiente para ${first.productName}: pediste ${first.requested} y hay ${first.available}. No se registró la venta ni se descontó stock.`,
          details: insufficient,
        });
      }

      const pricedItems = items.map((item) => {
        const product = byId.get(item.productId)!;
        const unitCents = Math.round(Number(product.price) * 100);
        return {
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitCents,
          subtotalCents: unitCents * item.quantity,
        };
      });

      const totalCents = pricedItems.reduce((sum, item) => sum + item.subtotalCents, 0);

      const saleResult = await client.query<{ id: string; created_at: Date }>(
        `INSERT INTO sales (user_id, customer_name, total)
         VALUES ($1, $2, $3)
         RETURNING id, created_at`,
        [seller.id, customerName, (totalCents / 100).toFixed(2)],
      );
      const saleId = saleResult.rows[0].id;

      for (const item of pricedItems) {
        await client.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            saleId,
            item.productId,
            item.productName,
            item.quantity,
            (item.unitCents / 100).toFixed(2),
            (item.subtotalCents / 100).toFixed(2),
          ],
        );

        const update = await client.query(
          `UPDATE products
           SET stock = stock - $2, version = version + 1, updated_at = now()
           WHERE id = $1 AND stock >= $2`,
          [item.productId, item.quantity],
        );

        if (update.rowCount !== 1) {
          throw new ConflictException({
            statusCode: 409,
            code: 'STOCK_INSUFICIENTE',
            message: 'El stock cambió durante la venta. Intenta nuevamente.',
          });
        }
      }

      return {
        id: saleId,
        customerName,
        total: Number((totalCents / 100).toFixed(2)),
        status: 'COMPLETADA',
        createdAt: saleResult.rows[0].created_at,
        seller: { id: seller.id, username: seller.username, fullName: seller.fullName },
        items: pricedItems.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: Number((item.unitCents / 100).toFixed(2)),
          subtotal: Number((item.subtotalCents / 100).toFixed(2)),
        })),
      };
    });
  }

  async findAll(): Promise<Sale[]> {
    const result = await this.db.query<SaleRow>(
      `SELECT s.id, s.customer_name, s.total, s.status, s.created_at,
              u.id AS seller_id, u.username AS seller_username, u.full_name AS seller_full_name,
              COALESCE(
                json_agg(
                  json_build_object(
                    'productId', si.product_id,
                    'productName', si.product_name,
                    'quantity', si.quantity,
                    'unitPrice', si.unit_price,
                    'subtotal', si.subtotal
                  )
                  ORDER BY si.product_name
                ) FILTER (WHERE si.id IS NOT NULL),
                '[]'
              ) AS items
       FROM sales s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN sale_items si ON si.sale_id = s.id
       GROUP BY s.id, u.id
       ORDER BY s.created_at DESC
       LIMIT 200`,
    );

    return result.rows.map((row) => ({
      id: row.id,
      customerName: row.customer_name,
      total: Number(row.total),
      status: row.status,
      createdAt: row.created_at,
      seller: {
        id: row.seller_id,
        username: row.seller_username,
        fullName: row.seller_full_name,
      },
      items: row.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        subtotal: Number(item.subtotal),
      })),
    }));
  }
}
