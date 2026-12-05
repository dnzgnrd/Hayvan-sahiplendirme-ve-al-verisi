-- SQLite (yerel): server/patili.sqlite
-- Sipariş tabloları + ürün price_kurus
-- Supabase URL: yok (bu proje yerel SQLite kullanır)
-- Not: api.php ensureSchema / migrateProductsPriceKurus aynı yapıyı otomatik kurar.

ALTER TABLE products ADD COLUMN price_kurus INTEGER;

UPDATE products
SET price_kurus = CAST(ROUND(price * 100) AS INTEGER)
WHERE price_kurus IS NULL OR price_kurus = 0;

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    payment_method TEXT NOT NULL,
    total_kurus INTEGER NOT NULL,
    shipping_kurus INTEGER NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    district TEXT NOT NULL,
    address TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER,
    name TEXT NOT NULL,
    unit_price_kurus INTEGER NOT NULL,
    qty INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
