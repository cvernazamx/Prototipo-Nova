import type { Product, ProductInput, Sale, Session, User } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
export const SESSION_KEY = 'nova.session';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: Array<{
    productId: string;
    productName: string;
    requested: number;
    available: number;
  }>;
  readonly currentProduct?: Product;

  constructor(
    status: number,
    message: string,
    options: {
      code?: string;
      details?: ApiError['details'];
      currentProduct?: Product;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = options.code;
    this.details = options.details;
    this.currentProduct = options.currentProduct;
  }
}

function readToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return (JSON.parse(raw) as Session).accessToken ?? null;
  } catch {
    return null;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.auth !== false) {
    const token = readToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'No se pudo contactar al servidor. Revisa que el backend esté encendido.');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const body = payload as
      | {
          message?: string | string[];
          code?: string;
          details?: ApiError['details'];
          currentProduct?: Product;
        }
      | null;
    const message = Array.isArray(body?.message)
      ? body.message.join(' ')
      : body?.message ?? 'La operación no se pudo completar.';
    throw new ApiError(response.status, message, {
      code: body?.code,
      details: body?.details,
      currentProduct: body?.currentProduct,
    });
  }

  return payload as T;
}

export const api = {
  login(username: string, password: string): Promise<Session> {
    return request<Session>('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    });
  },

  me(): Promise<User> {
    return request<User>('/auth/me');
  },

  listProducts(params: { search?: string; active?: boolean } = {}): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.active !== undefined) query.set('active', String(params.active));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<Product[]>(`/products${suffix}`);
  },

  createProduct(input: ProductInput): Promise<Product> {
    return request<Product>('/products', { method: 'POST', body: input });
  },

  updateProduct(
    id: string,
    input: Partial<ProductInput> & { version: number },
  ): Promise<Product> {
    return request<Product>(`/products/${id}`, { method: 'PATCH', body: input });
  },

  registerSale(input: {
    customerName?: string;
    shippingAmount?: number;
    items: Array<{ productId: string; quantity: number }>;
  }): Promise<Sale> {
    return request<Sale>('/sales', { method: 'POST', body: input });
  },

  listSales(): Promise<Sale[]> {
    return request<Sale[]>('/sales');
  },
};
