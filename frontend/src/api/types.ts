export type Role = 'ADMINISTRADOR' | 'OPERARIO';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: Role;
}

export interface Session {
  accessToken: string;
  user: User;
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
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  customerName: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  shippingAmount: number;
  total: number;
  status: string;
  createdAt: string;
  seller: { id: string; username: string; fullName: string };
  items: SaleItem[];
}

export interface ProductInput {
  sku: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  active?: boolean;
}
