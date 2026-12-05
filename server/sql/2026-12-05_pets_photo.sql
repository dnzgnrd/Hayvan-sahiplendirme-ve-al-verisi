-- SQLite (yerel): server/patili.sqlite
-- pets tablosuna photo sütunu (yoksa otomatik migrasyon da api.php içinde çalışır)

ALTER TABLE pets ADD COLUMN photo TEXT;
