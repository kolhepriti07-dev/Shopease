-- Idempotent schema; applied automatically on server start.

CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  rating      NUMERIC(2, 1) NOT NULL DEFAULT 0,
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  emoji       TEXT NOT NULL DEFAULT '📦',
  color       TEXT NOT NULL DEFAULT '#f1f5f9',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES "user" (id) ON DELETE CASCADE,
  client_id     TEXT, -- legacy: anonymous browser ID from before authentication
  status        TEXT NOT NULL DEFAULT 'Processing',
  shipping      JSONB NOT NULL,
  subtotal      NUMERIC(10, 2) NOT NULL,
  shipping_cost NUMERIC(10, 2) NOT NULL,
  tax           NUMERIC(10, 2) NOT NULL,
  total         NUMERIC(10, 2) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Upgrade databases created before authentication was added.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user" (id) ON DELETE CASCADE;
ALTER TABLE orders ALTER COLUMN client_id DROP NOT NULL;
DROP INDEX IF EXISTS orders_client_created_idx;

CREATE INDEX IF NOT EXISTS orders_user_created_idx ON orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products (id),
  name       TEXT NOT NULL,
  emoji      TEXT NOT NULL,
  color      TEXT NOT NULL,
  price      NUMERIC(10, 2) NOT NULL,
  qty        INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (order_id, product_id)
);
