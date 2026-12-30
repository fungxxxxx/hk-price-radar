-- =====================================================================
-- HK Price Radar — PostgreSQL Database Schema
-- Stores: Wellcome, PNS (PARKnSHOP), Mannings, Watsons, CU eShop
-- Core tables: products, store_listings, price_history, alerts
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Store enum for the 5 supported Hong Kong retailers
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'store_id') THEN
    CREATE TYPE store_id AS ENUM ('wellcome', 'pns', 'mannings', 'watsons', 'cuapp');
  END IF;
END$$;

-- 1. Canonical Products (Entity-matched across retailers)
CREATE TABLE IF NOT EXISTS products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT NOT NULL UNIQUE,
  barcode_ean     TEXT UNIQUE,               -- EAN-13 / GTIN for exact SKU matching
  name            TEXT NOT NULL,             -- Canonical display name (zh-HK)
  name_en         TEXT,                      -- Optional English name for bilingual search
  brand           TEXT NOT NULL,
  category        TEXT NOT NULL,             -- e.g. 飲品, 個人護理, 家居清潔, 糧油雜貨, 零食
  spec_text       TEXT NOT NULL,             -- e.g. "250ml × 6", "10卷裝"
  unit_qty        NUMERIC(10, 3) NOT NULL CHECK (unit_qty > 0), -- Normalized quantity
  unit_label      TEXT NOT NULL,             -- e.g. "100ml", "100g", "卷", "kg", "包"
  image_url       TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING gin (
  to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(name_en, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(spec_text, ''))
);

-- 2. Store Listings (Latest scraped/API snapshot per product per store)
CREATE TABLE IF NOT EXISTS store_listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store           store_id NOT NULL,
  external_sku    TEXT NOT NULL,             -- Retailer's internal product ID / SKU
  title_raw       TEXT NOT NULL,             -- Original title from retailer
  product_url     TEXT NOT NULL,
  image_url       TEXT,
  current_price   NUMERIC(10, 2) NOT NULL CHECK (current_price >= 0),
  original_price  NUMERIC(10, 2),            -- Strikethrough / RRP if available
  currency        CHAR(3) NOT NULL DEFAULT 'HKD',
  in_stock        BOOLEAN NOT NULL DEFAULT TRUE,
  promo_tag       TEXT,                      -- e.g. "yuu會員價", "買2件$39", "易賞錢特價"
  member_only     BOOLEAN NOT NULL DEFAULT FALSE,
  match_score     NUMERIC(4, 3) NOT NULL DEFAULT 1.000, -- Confidence of SKU matching (0..1)
  raw_payload     JSONB,                     -- Optional cached raw API response for debugging
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (store, external_sku),
  UNIQUE (product_id, store)
);

CREATE INDEX IF NOT EXISTS idx_store_listings_product ON store_listings(product_id);
CREATE INDEX IF NOT EXISTS idx_store_listings_store_price ON store_listings(store, current_price);
CREATE INDEX IF NOT EXISTS idx_store_listings_checked_at ON store_listings(last_checked_at DESC);

-- 3. Price History (Time-series snapshots for 30d/90d trend charts)
CREATE TABLE IF NOT EXISTS price_history (
  id              BIGSERIAL PRIMARY KEY,
  listing_id      UUID NOT NULL REFERENCES store_listings(id) ON DELETE CASCADE,
  product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store           store_id NOT NULL,
  price           NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  original_price  NUMERIC(10, 2),
  in_stock        BOOLEAN NOT NULL DEFAULT TRUE,
  promo_tag       TEXT,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_history_product_time ON price_history(product_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_price_history_listing_time ON price_history(listing_id, recorded_at DESC);

-- 4. User Price Alerts (Target price notifications)
CREATE TABLE IF NOT EXISTS alerts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  target_price    NUMERIC(10, 2) NOT NULL CHECK (target_price > 0),
  stores          store_id[] NOT NULL DEFAULT ARRAY['wellcome','pns','mannings','watsons','cuapp']::store_id[],
  channel         TEXT NOT NULL DEFAULT 'in_app', -- 'in_app' | 'email' | 'telegram' | 'webhook'
  contact_target  TEXT,                           -- email address / chat_id / webhook URL
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_triggered_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_active_product ON alerts(product_id) WHERE is_active = TRUE;

-- Convenience view: lowest in-stock price vs highest price per canonical product
CREATE OR REPLACE VIEW v_product_price_summary AS
SELECT
  p.id AS product_id,
  p.name,
  p.brand,
  p.category,
  p.spec_text,
  p.unit_qty,
  p.unit_label,
  MIN(sl.current_price) FILTER (WHERE sl.in_stock) AS lowest_price,
  MAX(sl.current_price) AS highest_price,
  COUNT(sl.id) AS store_count,
  MAX(sl.last_checked_at) AS last_checked_at
FROM products p
LEFT JOIN store_listings sl ON sl.product_id = p.id
GROUP BY p.id;
