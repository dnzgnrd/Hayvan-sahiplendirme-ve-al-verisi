-- SQLite (yerel): server/patili.sqlite
-- Ürün indirimleri, paketler, kuponlar, sipariş indirim alanları
-- Supabase URL: yok (bu proje yerel SQLite kullanır)
-- Not: api.php migrateShopPromotions() aynı şemayı otomatik uygular.

ALTER TABLE products ADD COLUMN sale_price_kurus INTEGER;
ALTER TABLE products ADD COLUMN sale_starts_at TEXT;
ALTER TABLE products ADD COLUMN sale_ends_at TEXT;

ALTER TABLE orders ADD COLUMN coupon_code TEXT;
ALTER TABLE orders ADD COLUMN discount_total_kurus INTEGER NOT NULL DEFAULT 0;

ALTER TABLE order_items ADD COLUMN bundle_id INTEGER;
ALTER TABLE order_items ADD COLUMN list_price_kurus INTEGER;
ALTER TABLE order_items ADD COLUMN discount_kurus INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS bundles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    photo TEXT,
    price_kurus INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    starts_at TEXT,
    ends_at TEXT
);

CREATE TABLE IF NOT EXISTS bundle_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bundle_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (bundle_id) REFERENCES bundles(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    value INTEGER NOT NULL,
    min_cart_kurus INTEGER NOT NULL DEFAULT 0,
    max_uses INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT,
    active INTEGER NOT NULL DEFAULT 1
);
