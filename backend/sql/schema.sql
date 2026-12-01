-- Esquema de Comercial Nova (PostgreSQL 14+)
-- Ejecutado por `npm run db:setup` (scripts/setup-db.ts).

CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name     text NOT NULL,
  role          text NOT NULL CHECK (role IN ('ADMINISTRADOR', 'OPERARIO')),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku         text NOT NULL UNIQUE,
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  price       numeric(12, 2) NOT NULL CHECK (price >= 0),
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  version     integer NOT NULL DEFAULT 1,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id),
  customer_name   text NOT NULL DEFAULT 'Consumidor final',
  subtotal        numeric(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  tax_rate        numeric(5, 2) NOT NULL DEFAULT 15.00 CHECK (tax_rate >= 0),
  tax_amount      numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  shipping_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_amount >= 0),
  total           numeric(12, 2) NOT NULL CHECK (total >= 0),
  status          text NOT NULL DEFAULT 'COMPLETADA',
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Migración para bases creadas con la versión anterior del prototipo.
ALTER TABLE sales ADD COLUMN IF NOT EXISTS subtotal numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS tax_rate numeric(5, 2) NOT NULL DEFAULT 15.00;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS tax_amount numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS shipping_amount numeric(12, 2) NOT NULL DEFAULT 0;
UPDATE sales SET subtotal = total WHERE subtotal = 0 AND tax_amount = 0 AND total > 0;

CREATE TABLE IF NOT EXISTS sale_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id      uuid NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id   uuid NOT NULL REFERENCES products(id),
  product_name text NOT NULL,
  quantity     integer NOT NULL CHECK (quantity > 0),
  unit_price   numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  subtotal     numeric(12, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS idx_products_name ON products (name);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items (sale_id);
