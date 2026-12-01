import { Injectable } from '@nestjs/common';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Sale, SalesRepository } from './sales.repository';

@Injectable()
export class SalesService {
  constructor(private readonly repository: SalesRepository) {}

  register(seller: AuthUser, dto: CreateSaleDto): Promise<Sale> {
    const merged = new Map<string, number>();
    for (const item of dto.items) {
      merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
    }

    const items = [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }));
    const customerName = dto.customerName?.trim() || 'Consumidor final';

    return this.repository.createSale(seller, customerName, items);
  }

  list(): Promise<Sale[]> {
    return this.repository.findAll();
  }
}
