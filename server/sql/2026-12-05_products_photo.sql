-- SQLite (yerel): server/patili.sqlite
-- products tablosuna photo sütunu (yoksa api.php otomatik migrasyon da uygular)

ALTER TABLE products ADD COLUMN photo TEXT;
