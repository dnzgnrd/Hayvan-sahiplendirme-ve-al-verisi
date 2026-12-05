<?php
declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . 'pricing.php';

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api#', '', $uri) ?: '/';
$path = rtrim($path, '/') ?: '/';

$uploadsDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
$uploadsProductsDir = $uploadsDir . DIRECTORY_SEPARATOR . 'products';
if (!is_dir($uploadsDir)) {
    mkdir($uploadsDir, 0755, true);
}
if (!is_dir($uploadsProductsDir)) {
    mkdir($uploadsProductsDir, 0755, true);
}

$dbPath = __DIR__ . DIRECTORY_SEPARATOR . 'patili.sqlite';

try {
    $pdo = new PDO('sqlite:' . $dbPath);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON');
    ensureSchema($pdo);
    seedIfEmpty($pdo);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Veritabanı hatası: ' . $e->getMessage()], 500);
}

try {
    route($pdo, $method, $path);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Sunucu hatası: ' . $e->getMessage()], 500);
}

function jsonResponse(array $data, int $status = 200): void
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function uploadsDir(): string
{
    return __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        jsonResponse(['error' => 'Geçersiz JSON gövdesi.'], 400);
    }
    return $data;
}

function clampString(string $value, int $max): string
{
    $value = trim($value);
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max);
    }
    return substr($value, 0, $max);
}

function currentUser(PDO $pdo): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?');
    $stmt->execute([(int) $_SESSION['user_id']]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function requireUser(PDO $pdo): array
{
    $user = currentUser($pdo);
    if (!$user) {
        jsonResponse(['error' => 'Bu işlem için giriş yapmalısın.'], 401);
    }
    return $user;
}

function requireAdmin(PDO $pdo): array
{
    $user = requireUser($pdo);
    if (($user['role'] ?? '') !== 'admin') {
        jsonResponse(['error' => 'Bu işlem için yönetici yetkisi gerekli.'], 403);
    }
    return $user;
}

function ensureSchema(PDO $pdo): void
{
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS pets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            age INTEGER NOT NULL,
            about TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'available',
            photo TEXT,
            created_by INTEGER,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (created_by) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS adoption_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pet_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            phone TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            UNIQUE(pet_id, user_id),
            FOREIGN KEY (pet_id) REFERENCES pets(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS answers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (question_id) REFERENCES questions(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS answer_likes (
            answer_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            PRIMARY KEY (answer_id, user_id),
            FOREIGN KEY (answer_id) REFERENCES answers(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS clinics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            phone TEXT NOT NULL,
            address TEXT NOT NULL,
            open_hours TEXT NOT NULL,
            is_24h INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            price_kurus INTEGER,
            category TEXT NOT NULL,
            photo TEXT
        );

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
    ");

    migratePetsPhotoColumn($pdo);
    migrateProductsPhotoColumn($pdo);
    migrateProductsPriceKurus($pdo);
    migrateShopPromotions($pdo);
}

function tableHasColumn(PDO $pdo, string $table, string $column): bool
{
    $cols = $pdo->query('PRAGMA table_info(' . $table . ')')->fetchAll();
    foreach ($cols as $col) {
        if (($col['name'] ?? '') === $column) {
            return true;
        }
    }
    return false;
}

function migratePetsPhotoColumn(PDO $pdo): void
{
    if (!tableHasColumn($pdo, 'pets', 'photo')) {
        $pdo->exec('ALTER TABLE pets ADD COLUMN photo TEXT');
    }
}

function migrateProductsPhotoColumn(PDO $pdo): void
{
    if (!tableHasColumn($pdo, 'products', 'photo')) {
        $pdo->exec('ALTER TABLE products ADD COLUMN photo TEXT');
    }
}

function migrateProductsPriceKurus(PDO $pdo): void
{
    if (!tableHasColumn($pdo, 'products', 'price_kurus')) {
        $pdo->exec('ALTER TABLE products ADD COLUMN price_kurus INTEGER');
    }
    $pdo->exec(
        'UPDATE products SET price_kurus = CAST(ROUND(price * 100) AS INTEGER)
         WHERE price_kurus IS NULL OR price_kurus = 0'
    );
}

function migrateShopPromotions(PDO $pdo): void
{
    $productCols = [
        'sale_price_kurus' => 'INTEGER',
        'sale_starts_at' => 'TEXT',
        'sale_ends_at' => 'TEXT',
    ];
    foreach ($productCols as $col => $type) {
        if (!tableHasColumn($pdo, 'products', $col)) {
            $pdo->exec("ALTER TABLE products ADD COLUMN {$col} {$type}");
        }
    }

    if (!tableHasColumn($pdo, 'orders', 'coupon_code')) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN coupon_code TEXT');
    }
    if (!tableHasColumn($pdo, 'orders', 'discount_total_kurus')) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN discount_total_kurus INTEGER NOT NULL DEFAULT 0');
    }

    if (!tableHasColumn($pdo, 'order_items', 'bundle_id')) {
        $pdo->exec('ALTER TABLE order_items ADD COLUMN bundle_id INTEGER');
    }
    if (!tableHasColumn($pdo, 'order_items', 'list_price_kurus')) {
        $pdo->exec('ALTER TABLE order_items ADD COLUMN list_price_kurus INTEGER');
    }
    if (!tableHasColumn($pdo, 'order_items', 'discount_kurus')) {
        $pdo->exec('ALTER TABLE order_items ADD COLUMN discount_kurus INTEGER NOT NULL DEFAULT 0');
    }

    // Eski satırlarda list_price boşsa unit ile doldur
    $pdo->exec(
        'UPDATE order_items
         SET list_price_kurus = unit_price_kurus
         WHERE list_price_kurus IS NULL'
    );

    seedPromotionsIfEmpty($pdo);
}

function seedPromotionsIfEmpty(PDO $pdo): void
{
    // ÖRNEK VERİ, gerçek fiyatlarla değiştir
    $couponCount = (int) $pdo->query('SELECT COUNT(*) FROM coupons')->fetchColumn();
    if ($couponCount === 0) {
        // ÖRNEK VERİ, gerçek fiyatlarla değiştir — %10, min 150 TL, 100 kullanım
        $pdo->prepare(
            'INSERT INTO coupons (code, type, value, min_cart_kurus, max_uses, used_count, expires_at, active)
             VALUES (?, ?, ?, ?, ?, 0, ?, 1)'
        )->execute([
            'PATILI10',
            'percent',
            10,
            15000,
            100,
            pricingNow()->modify('+60 days')->format('Y-m-d H:i:s'),
        ]);
    }

    $bundleCount = (int) $pdo->query('SELECT COUNT(*) FROM bundles')->fetchColumn();
    if ($bundleCount > 0) {
        return;
    }

    $productIds = $pdo->query('SELECT id, price_kurus FROM products ORDER BY id ASC')->fetchAll();
    if (count($productIds) < 4) {
        return;
    }

    // ÖRNEK VERİ, gerçek fiyatlarla değiştir — ürün 1 indirimi
    $saleEnds = pricingNow()->modify('+14 days')->format('Y-m-d H:i:s');
    $pdo->prepare(
        'UPDATE products
         SET sale_price_kurus = ?, sale_starts_at = datetime(\'now\'), sale_ends_at = ?
         WHERE id = ?'
    )->execute([
        // ÖRNEK: liste 34990 → 29990
        29990,
        $saleEnds,
        (int) $productIds[0]['id'],
    ]);

    // ÖRNEK VERİ, gerçek fiyatlarla değiştir — Yeni yavru paketi (ürün 1+2)
    $p1 = (int) $productIds[0]['price_kurus'];
    $p2 = (int) $productIds[1]['price_kurus'];
    $bundle1Price = (int) max(100, round(($p1 + $p2) * 0.85)); // örnek ~%15 paket indirimi
    $pdo->prepare(
        'INSERT INTO bundles (name, description, photo, price_kurus, active, starts_at, ends_at)
         VALUES (?, ?, NULL, ?, 1, datetime(\'now\'), ?)'
    )->execute([
        'Yeni yavru paketi',
        // ÖRNEK VERİ, gerçek fiyatlarla değiştir
        'Yavru dostun için mama + aksesuar başlangıç seti (ÖRNEK VERİ).',
        $bundle1Price,
        $saleEnds,
    ]);
    $b1 = (int) $pdo->lastInsertId();
    $bi = $pdo->prepare('INSERT INTO bundle_items (bundle_id, product_id, qty) VALUES (?, ?, ?)');
    $bi->execute([$b1, (int) $productIds[0]['id'], 1]);
    $bi->execute([$b1, (int) $productIds[1]['id'], 1]);

    // ÖRNEK VERİ, gerçek fiyatlarla değiştir — Kedi bakım paketi (ürün 1+5+6)
    $p5 = (int) ($productIds[4]['price_kurus'] ?? $productIds[2]['price_kurus']);
    $p6 = (int) ($productIds[5]['price_kurus'] ?? $productIds[3]['price_kurus']);
    $id5 = (int) ($productIds[4]['id'] ?? $productIds[2]['id']);
    $id6 = (int) ($productIds[5]['id'] ?? $productIds[3]['id']);
    $bundle2Price = (int) max(100, round(($p1 + $p5 + $p6) * 0.8));
    $pdo->prepare(
        'INSERT INTO bundles (name, description, photo, price_kurus, active, starts_at, ends_at)
         VALUES (?, ?, NULL, ?, 1, datetime(\'now\'), ?)'
    )->execute([
        'Kedi bakım paketi',
        // ÖRNEK VERİ, gerçek fiyatlarla değiştir
        'Mama, oyuncak ve tarama fırçası — örnek paket fiyatı.',
        $bundle2Price,
        null,
    ]);
    $b2 = (int) $pdo->lastInsertId();
    $bi->execute([$b2, (int) $productIds[0]['id'], 1]);
    $bi->execute([$b2, $id5, 1]);
    $bi->execute([$b2, $id6, 1]);
}

/** @return array<string, mixed> */
function appConfig(): array
{
    static $config = null;
    if ($config === null) {
        $path = __DIR__ . DIRECTORY_SEPARATOR . 'config.php';
        $loaded = is_file($path) ? require $path : [];
        $config = is_array($loaded) ? $loaded : [];
    }
    return $config;
}

function calcShippingKurus(int $subtotalKurus): int
{
    $cfg = appConfig();
    $flat = (int) ($cfg['shipping_flat_kurus'] ?? 4990);
    $freeAbove = (int) ($cfg['shipping_free_above_kurus'] ?? 50000);
    if ($subtotalKurus <= 0) {
        return 0;
    }
    if ($subtotalKurus >= $freeAbove) {
        return 0;
    }
    return max(0, $flat);
}

/** @param array<string, mixed> $row */
function normalizeProductRow(array $row): array
{
    $price = productEffectivePrice($row);
    $kurus = $price['list'];

    return [
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'price_kurus' => $kurus,
        'sale_price_kurus' => $price['on_sale'] ? $price['unit'] : null,
        'sale_percent' => $price['percent'],
        'sale_ends_at' => $price['sale_ends_at'],
        'on_sale' => $price['on_sale'],
        'effective_price_kurus' => $price['unit'],
        'savings_kurus' => $price['discount'],
        'category' => (string) $row['category'],
        'photo' => isset($row['photo']) && $row['photo'] !== '' ? (string) $row['photo'] : null,
        // admin için ham alanlar
        'sale_starts_at' => isset($row['sale_starts_at']) && $row['sale_starts_at'] !== ''
            ? (string) $row['sale_starts_at'] : null,
        'raw_sale_price_kurus' => isset($row['sale_price_kurus']) && $row['sale_price_kurus'] !== null && $row['sale_price_kurus'] !== ''
            ? (int) $row['sale_price_kurus'] : null,
    ];
}

function seedIfEmpty(PDO $pdo): void
{
    $petCount = (int) $pdo->query('SELECT COUNT(*) FROM pets')->fetchColumn();
    if ($petCount === 0) {
        $pets = [
            ['Pamuk', 'kedi', 2, 'Sakin, kucak seven turuncu bir kedi. Pencere kenarını çok sever.'],
            ['Lokum', 'kedi', 1, 'Oyuncu yavru kedi. Tüy yumağı peşinde koşmayı sever.'],
            ['Boncuk', 'köpek', 3, 'Enerjik golden karışımı. Sabah yürüyüşlerine bayılır.'],
            ['Zeytin', 'köpek', 5, 'Sakin ve sadık. Apartman hayatına uyumlu.'],
            ['Fındık', 'tavşan', 1, 'Yumuşak tüylü, elden mama yemeyi seven bir dost.'],
            ['Mırmır', 'kedi', 4, 'Gözleri iri, kişiliği büyük. Sessiz evleri sever.'],
            ['Cikcik', 'kuş', 2, 'Neşeli muhabbet kuşu. Islık çalmayı öğreniyor.'],
            ['Toprak', 'köpek', 2, 'Orta boy karışık ırk. Çocuklarla iyi anlaşır.'],
        ];
        $stmt = $pdo->prepare('INSERT INTO pets (name, type, age, about, status) VALUES (?, ?, ?, ?, \'available\')');
        foreach ($pets as $pet) {
            $stmt->execute($pet);
        }
    }

    $clinicCount = (int) $pdo->query('SELECT COUNT(*) FROM clinics')->fetchColumn();
    if ($clinicCount === 0) {
        $clinics = clinicSeedRows();
        $stmt = $pdo->prepare(
            'INSERT INTO clinics (name, lat, lng, phone, address, open_hours, is_24h) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($clinics as $clinic) {
            $stmt->execute($clinic);
        }
    } else {
        migrateClinicOpenHours($pdo);
    }

    $productCount = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    if ($productCount === 0) {
        $products = [
            ['Premium kedi maması 2kg', 349.90, 'mama'],
            ['Köpek tasması (renkli)', 129.50, 'aksesuar'],
            ['Kuş yemi karışımı 1kg', 89.00, 'mama'],
            ['Tavşan peleti 1.5kg', 119.00, 'mama'],
            ['Oyuncak fare (kedi)', 59.90, 'oyuncak'],
            ['Tüy tarama fırçası', 79.90, 'bakım'],
        ];
        $stmt = $pdo->prepare(
            'INSERT INTO products (name, price, price_kurus, category) VALUES (?, ?, ?, ?)'
        );
        foreach ($products as $product) {
            $price = (float) $product[1];
            $stmt->execute([
                $product[0],
                $price,
                (int) round($price * 100),
                $product[2],
            ]);
        }
    }
}

/** @return list<array{0:string,1:float,2:float,3:string,4:string,5:string,6:int}> */
function clinicSeedRows(): array
{
    $week = static function (string $weekday, string $saturday = 'kapalı', string $sunday = 'kapalı'): string {
        return json_encode([
            'pazartesi' => $weekday,
            'sali' => $weekday,
            'carsamba' => $weekday,
            'persembe' => $weekday,
            'cuma' => $weekday,
            'cumartesi' => $saturday,
            'pazar' => $sunday,
        ], JSON_UNESCAPED_UNICODE);
    };

    return [
        [
            'Patili Acil Klinik',
            41.0082,
            28.9784,
            '0212 555 0101',
            'Fatih, İstanbul',
            $week('00:00-24:00', '00:00-24:00', '00:00-24:00'),
            1,
        ],
        [
            'Minik Pati Veteriner',
            41.0422,
            29.0067,
            '0216 555 0202',
            'Kadıköy, İstanbul',
            $week('09:00-19:00', '10:00-16:00', 'kapalı'),
            0,
        ],
        [
            'Sevgi Klinik',
            39.9208,
            32.8541,
            '0312 555 0303',
            'Çankaya, Ankara',
            $week('08:30-18:30', '09:00-14:00', 'kapalı'),
            0,
        ],
        [
            'Ege Dost Veteriner',
            38.4192,
            27.1287,
            '0232 555 0404',
            'Konak, İzmir',
            $week('09:00-20:00', '09:00-20:00', 'kapalı'),
            0,
        ],
        [
            'Karadeniz Hayvan Hastanesi',
            41.0015,
            39.7178,
            '0462 555 0505',
            'Ortahisar, Trabzon',
            $week('08:00-17:00', '09:00-13:00', 'kapalı'),
            0,
        ],
    ];
}

function migrateClinicOpenHours(PDO $pdo): void
{
    $rows = $pdo->query('SELECT id, open_hours FROM clinics')->fetchAll();
    $byName = [];
    foreach (clinicSeedRows() as $seed) {
        $byName[$seed[0]] = $seed[5];
    }

    $names = $pdo->query('SELECT id, name FROM clinics')->fetchAll();
    $update = $pdo->prepare('UPDATE clinics SET open_hours = ? WHERE id = ?');

    foreach ($names as $row) {
        $hours = null;
        foreach ($rows as $h) {
            if ((int) $h['id'] === (int) $row['id']) {
                $hours = (string) $h['open_hours'];
                break;
            }
        }
        if ($hours === null) {
            continue;
        }
        // Eski toplu anahtarlar kaldıysa gün bazlı seed'e geç
        if (
            str_contains($hours, 'hafta_ici')
            || str_contains($hours, 'pazartesi_cuma')
            || str_contains($hours, 'her_gun')
        ) {
            $name = (string) $row['name'];
            if (isset($byName[$name])) {
                $update->execute([$byName[$name], (int) $row['id']]);
            }
        }
    }
}

function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
{
    $earth = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLng = deg2rad($lng2 - $lng1);
    $a = sin($dLat / 2) ** 2
        + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
    $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
    return $earth * $c;
}

function route(PDO $pdo, string $method, string $path): void
{
    if ($method === 'GET' && $path === '/me') {
        jsonResponse(['user' => currentUser($pdo)]);
    }

    if ($method === 'POST' && $path === '/register') {
        handleRegister($pdo);
    }

    if ($method === 'POST' && $path === '/login') {
        handleLogin($pdo);
    }

    if ($method === 'POST' && $path === '/logout') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', (bool) $params['secure'], (bool) $params['httponly']);
        }
        session_destroy();
        jsonResponse(['message' => 'Çıkış yapıldı.']);
    }

    if ($method === 'GET' && preg_match('#^/uploads/((?:products/)?[a-zA-Z0-9._-]+)$#', $path, $m)) {
        handleServeUpload($m[1]);
    }

    if ($method === 'GET' && $path === '/pets') {
        handleGetPets($pdo);
    }

    if ($method === 'GET' && preg_match('#^/pets/(\d+)$#', $path, $m)) {
        handleGetPet($pdo, (int) $m[1]);
    }

    if ($method === 'POST' && $path === '/pets') {
        handleCreatePet($pdo);
    }

    if ($method === 'DELETE' && preg_match('#^/pets/(\d+)$#', $path, $m)) {
        handleDeletePet($pdo, (int) $m[1]);
    }

    if ($method === 'POST' && preg_match('#^/pets/(\d+)/apply$#', $path, $m)) {
        handleApplyPet($pdo, (int) $m[1]);
    }

    if ($method === 'GET' && $path === '/questions') {
        handleGetQuestions($pdo);
    }

    if ($method === 'POST' && $path === '/questions') {
        handleCreateQuestion($pdo);
    }

    if ($method === 'POST' && preg_match('#^/questions/(\d+)/answers$#', $path, $m)) {
        handleCreateAnswer($pdo, (int) $m[1]);
    }

    if ($method === 'POST' && preg_match('#^/answers/(\d+)/like$#', $path, $m)) {
        handleToggleLike($pdo, (int) $m[1]);
    }

    if ($method === 'GET' && $path === '/clinics') {
        handleGetClinics($pdo);
    }

    if ($method === 'GET' && $path === '/products') {
        handleGetProducts($pdo);
    }

    if ($method === 'POST' && preg_match('#^/products/(\d+)/photo$#', $path, $m)) {
        handleUploadProductPhoto($pdo, (int) $m[1]);
    }

    if ($method === 'GET' && $path === '/stats') {
        handleGetStats($pdo);
    }

    if ($method === 'POST' && $path === '/orders') {
        handleCreateOrder($pdo);
    }

    if ($method === 'GET' && $path === '/orders') {
        handleListOrders($pdo);
    }

    if ($method === 'GET' && preg_match('#^/orders/(\d+)$#', $path, $m)) {
        handleGetOrder($pdo, (int) $m[1]);
    }

    if ($method === 'POST' && $path === '/cart/quote') {
        handleCartQuote($pdo);
    }

    if ($method === 'GET' && $path === '/bundles') {
        handleGetBundles($pdo);
    }

    if ($method === 'GET' && preg_match('#^/bundles/(\d+)$#', $path, $m)) {
        handleGetBundle($pdo, (int) $m[1]);
    }

    // --- admin shop ---
    if ($method === 'PATCH' && preg_match('#^/admin/products/(\d+)/sale$#', $path, $m)) {
        handleAdminProductSale($pdo, (int) $m[1]);
    }
    if ($method === 'GET' && $path === '/admin/bundles') {
        handleAdminListBundles($pdo);
    }
    if ($method === 'POST' && $path === '/admin/bundles') {
        handleAdminCreateBundle($pdo);
    }
    if ($method === 'PATCH' && preg_match('#^/admin/bundles/(\d+)$#', $path, $m)) {
        handleAdminUpdateBundle($pdo, (int) $m[1]);
    }
    if ($method === 'GET' && $path === '/admin/coupons') {
        handleAdminListCoupons($pdo);
    }
    if ($method === 'POST' && $path === '/admin/coupons') {
        handleAdminCreateCoupon($pdo);
    }
    if ($method === 'PATCH' && preg_match('#^/admin/coupons/(\d+)$#', $path, $m)) {
        handleAdminUpdateCoupon($pdo, (int) $m[1]);
    }

    jsonResponse(['error' => 'Endpoint bulunamadı.'], 404);
}

function handleRegister(PDO $pdo): void
{
    $body = readJsonBody();
    $name = clampString((string) ($body['name'] ?? ''), 100);
    $email = clampString((string) ($body['email'] ?? ''), 100);
    $password = (string) ($body['password'] ?? '');

    if ($name === '') {
        jsonResponse(['error' => 'Ad zorunludur.'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['error' => 'Geçerli bir e-posta adresi gir.'], 400);
    }
    if (strlen($password) < 6) {
        jsonResponse(['error' => 'Şifre en az 6 karakter olmalı.'], 400);
    }

    $check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $check->execute([$email]);
    if ($check->fetch()) {
        jsonResponse(['error' => 'Bu e-posta ile zaten kayıt olunmuş.'], 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO users (name, email, hash) VALUES (?, ?, ?)');
    $stmt->execute([$name, $email, $hash]);
    $userId = (int) $pdo->lastInsertId();

    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;

    $user = currentUser($pdo);
    jsonResponse(['user' => $user], 201);
}

function handleLogin(PDO $pdo): void
{
    $body = readJsonBody();
    $email = clampString((string) ($body['email'] ?? ''), 100);
    $password = (string) ($body['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonResponse(['error' => 'E-posta ve şifre gerekli.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id, hash FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, $row['hash'])) {
        jsonResponse(['error' => 'E-posta veya şifre hatalı.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $row['id'];

    jsonResponse(['user' => currentUser($pdo)]);
}

function firstDisplayName(string $fullName): string
{
    $fullName = trim($fullName);
    if ($fullName === '') {
        return 'Patili dost';
    }
    $parts = preg_split('/\s+/u', $fullName) ?: [];
    $first = $parts[0] ?? $fullName;
    return clampString($first, 40);
}

function normalizePetRow(array $pet, ?array $user, array $appliedIds = []): array
{
    $pet['id'] = (int) $pet['id'];
    $pet['age'] = (int) $pet['age'];
    $createdBy = $pet['created_by'] !== null ? (int) $pet['created_by'] : null;
    $pet['created_by'] = $createdBy;
    $pet['photo'] = isset($pet['photo']) && $pet['photo'] !== '' ? (string) $pet['photo'] : null;
    $pet['mine'] = $user !== null && $createdBy !== null && (int) $user['id'] === $createdBy;
    if ($user) {
        $pet['applied'] = in_array($pet['id'], $appliedIds, true);
    }
    return $pet;
}

/** Detay cevabı: kullanıcı id / e-posta / telefon yok. */
function publicPetDetail(array $pet, ?array $user, array $appliedIds, ?string $ownerDisplayName): array
{
    $row = normalizePetRow($pet, $user, $appliedIds);
    unset($row['created_by']);
    $row['owner_display_name'] = $ownerDisplayName !== null && $ownerDisplayName !== ''
        ? firstDisplayName($ownerDisplayName)
        : 'Patili dost';
    return $row;
}

function handleGetPets(PDO $pdo): void
{
    $user = currentUser($pdo);
    $pets = $pdo->query('SELECT * FROM pets ORDER BY created_at DESC, id DESC')->fetchAll();
    $appliedIds = [];

    if ($user) {
        $stmt = $pdo->prepare('SELECT pet_id FROM adoption_requests WHERE user_id = ?');
        $stmt->execute([(int) $user['id']]);
        $appliedIds = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    foreach ($pets as &$pet) {
        $pet = normalizePetRow($pet, $user, $appliedIds);
        // Liste cevabında da sahip kimliğini gizle
        unset($pet['created_by']);
    }
    unset($pet);

    jsonResponse(['pets' => $pets]);
}

function handleGetPet(PDO $pdo, int $petId): void
{
    $user = currentUser($pdo);
    $stmt = $pdo->prepare(
        'SELECT p.*, u.name AS owner_name
         FROM pets p
         LEFT JOIN users u ON u.id = p.created_by
         WHERE p.id = ?'
    );
    $stmt->execute([$petId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonResponse(['error' => 'Bu ilan artık yok.'], 404);
    }

    $appliedIds = [];
    if ($user) {
        $a = $pdo->prepare('SELECT pet_id FROM adoption_requests WHERE user_id = ?');
        $a->execute([(int) $user['id']]);
        $appliedIds = array_map('intval', $a->fetchAll(PDO::FETCH_COLUMN));
    }

    $ownerName = isset($row['owner_name']) ? (string) $row['owner_name'] : null;
    unset($row['owner_name']);
    $pet = publicPetDetail($row, $user, $appliedIds, $ownerName);

    $sim = $pdo->prepare(
        "SELECT * FROM pets
         WHERE type = ? AND id != ? AND status = 'available'
         ORDER BY created_at DESC, id DESC
         LIMIT 4"
    );
    $sim->execute([(string) $row['type'], $petId]);
    $similar = [];
    foreach ($sim->fetchAll() as $s) {
        $n = normalizePetRow($s, $user, $appliedIds);
        unset($n['created_by']);
        $similar[] = $n;
    }

    jsonResponse(['pet' => $pet, 'similar' => $similar]);
}

function handleCreatePet(PDO $pdo): void
{
    $user = requireUser($pdo);

    $contentType = $_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '';
    $isMultipart = stripos($contentType, 'multipart/form-data') !== false;

    if ($isMultipart) {
        $name = clampString((string) ($_POST['name'] ?? ''), 100);
        $type = clampString((string) ($_POST['type'] ?? ''), 50);
        $age = (int) ($_POST['age'] ?? 0);
        $about = clampString((string) ($_POST['about'] ?? ''), 500);
    } else {
        $body = readJsonBody();
        $name = clampString((string) ($body['name'] ?? ''), 100);
        $type = clampString((string) ($body['type'] ?? ''), 50);
        $age = (int) ($body['age'] ?? 0);
        $about = clampString((string) ($body['about'] ?? ''), 500);
    }

    if ($name === '' || $type === '' || $about === '') {
        jsonResponse(['error' => 'Ad, tür ve hakkında alanları zorunlu.'], 400);
    }
    if ($age < 0 || $age > 40) {
        jsonResponse(['error' => 'Yaş 0 ile 40 arasında olmalı.'], 400);
    }

    $photo = null;
    if ($isMultipart && isset($_FILES['photo']) && is_array($_FILES['photo'])) {
        $photo = storeUploadedPhoto($_FILES['photo']);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO pets (name, type, age, about, status, photo, created_by) VALUES (?, ?, ?, ?, \'available\', ?, ?)'
    );
    $stmt->execute([$name, $type, $age, $about, $photo, (int) $user['id']]);
    $id = (int) $pdo->lastInsertId();

    $get = $pdo->prepare('SELECT * FROM pets WHERE id = ?');
    $get->execute([$id]);
    $pet = normalizePetRow($get->fetch(), $user, []);

    jsonResponse(['pet' => $pet], 201);
}

function handleDeletePet(PDO $pdo, int $petId): void
{
    $user = requireUser($pdo);

    $stmt = $pdo->prepare('SELECT id, created_by, photo FROM pets WHERE id = ?');
    $stmt->execute([$petId]);
    $pet = $stmt->fetch();
    if (!$pet) {
        jsonResponse(['error' => 'İlan bulunamadı.'], 404);
    }
    if ((int) ($pet['created_by'] ?? 0) !== (int) $user['id']) {
        jsonResponse(['error' => 'Bu ilanı silme yetkin yok.'], 403);
    }

    $pdo->beginTransaction();
    try {
        $delReq = $pdo->prepare('DELETE FROM adoption_requests WHERE pet_id = ?');
        $delReq->execute([$petId]);
        $delPet = $pdo->prepare('DELETE FROM pets WHERE id = ?');
        $delPet->execute([$petId]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        jsonResponse(['error' => 'İlan silinemedi.'], 500);
    }

    if (!empty($pet['photo'])) {
        deletePhotoFile((string) $pet['photo']);
    }

    jsonResponse(['message' => 'İlan silindi.']);
}

function isSafeUploadRelativePath(string $relative): bool
{
    return (bool) preg_match('#^(products/)?[a-zA-Z0-9._-]+$#', $relative);
}

function storeUploadedPhoto(array $file, string $subdir = ''): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        jsonResponse(['error' => 'Fotoğraf yüklenemedi.'], 400);
    }
    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
        jsonResponse(['error' => 'Fotoğraf yüklenirken bir hata oluştu.'], 400);
    }

    $maxBytes = 3 * 1024 * 1024;
    if (($file['size'] ?? 0) > $maxBytes) {
        jsonResponse(['error' => 'Fotoğraf en fazla 3 MB olabilir.'], 400);
    }

    $tmp = (string) ($file['tmp_name'] ?? '');
    if ($tmp === '' || !is_uploaded_file($tmp)) {
        jsonResponse(['error' => 'Geçersiz yükleme.'], 400);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmp) ?: '';
    $map = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($map[$mime])) {
        jsonResponse(['error' => 'Sadece jpeg, png veya webp yükleyebilirsin.'], 400);
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $map[$mime];
    $relative = $subdir !== '' ? $subdir . '/' . $filename : $filename;
    if (!isSafeUploadRelativePath($relative)) {
        jsonResponse(['error' => 'Geçersiz dosya yolu.'], 400);
    }

    $destDir = uploadsDir() . ($subdir !== '' ? DIRECTORY_SEPARATOR . $subdir : '');
    if (!is_dir($destDir) && !mkdir($destDir, 0755, true) && !is_dir($destDir)) {
        jsonResponse(['error' => 'Fotoğraf kaydedilemedi.'], 500);
    }

    $dest = $destDir . DIRECTORY_SEPARATOR . $filename;
    if (!move_uploaded_file($tmp, $dest)) {
        jsonResponse(['error' => 'Fotoğraf kaydedilemedi.'], 500);
    }

    return $relative;
}

function deletePhotoFile(string $relative): void
{
    if (!isSafeUploadRelativePath($relative)) {
        return;
    }
    $path = uploadsDir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);
    if (is_file($path)) {
        unlink($path);
    }
}

function handleServeUpload(string $relative): void
{
    if (!isSafeUploadRelativePath($relative)) {
        jsonResponse(['error' => 'Geçersiz dosya adı.'], 400);
    }

    $path = uploadsDir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);
    if (!is_file($path)) {
        jsonResponse(['error' => 'Dosya bulunamadı.'], 404);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($path) ?: 'application/octet-stream';
    $allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!in_array($mime, $allowed, true)) {
        jsonResponse(['error' => 'Dosya sunulamıyor.'], 400);
    }

    header('Content-Type: ' . $mime);
    header('Content-Length: ' . (string) filesize($path));
    header('Cache-Control: public, max-age=86400');
    readfile($path);
    exit;
}

function handleUploadProductPhoto(PDO $pdo, int $productId): void
{
    requireAdmin($pdo);

    $stmt = $pdo->prepare('SELECT id, photo FROM products WHERE id = ?');
    $stmt->execute([$productId]);
    $product = $stmt->fetch();
    if (!$product) {
        jsonResponse(['error' => 'Ürün bulunamadı.'], 404);
    }

    if (!isset($_FILES['photo']) || !is_array($_FILES['photo'])) {
        jsonResponse(['error' => 'Fotoğraf seçilmedi.'], 400);
    }

    $relative = storeUploadedPhoto($_FILES['photo'], 'products');
    $old = isset($product['photo']) && $product['photo'] !== '' ? (string) $product['photo'] : null;

    $update = $pdo->prepare('UPDATE products SET photo = ? WHERE id = ?');
    $update->execute([$relative, $productId]);

    if ($old && $old !== $relative) {
        deletePhotoFile($old);
    }

    $get = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $get->execute([$productId]);
    $row = $get->fetch();
    jsonResponse(['product' => normalizeProductRow($row)]);
}

function handleApplyPet(PDO $pdo, int $petId): void
{
    $user = requireUser($pdo);
    $body = readJsonBody();
    $phone = clampString((string) ($body['phone'] ?? ''), 30);
    $note = clampString((string) ($body['note'] ?? ''), 500);

    if ($phone === '') {
        jsonResponse(['error' => 'Telefon numarası zorunlu.'], 400);
    }

    $petStmt = $pdo->prepare('SELECT id, status FROM pets WHERE id = ?');
    $petStmt->execute([$petId]);
    $pet = $petStmt->fetch();
    if (!$pet) {
        jsonResponse(['error' => 'Hayvan bulunamadı.'], 404);
    }
    if ($pet['status'] !== 'available') {
        jsonResponse(['error' => 'Bu hayvan için başvuru kabul edilmiyor.'], 400);
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO adoption_requests (pet_id, user_id, phone, note) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$petId, (int) $user['id'], $phone, $note]);
    } catch (PDOException $e) {
        jsonResponse(['error' => 'Bu hayvana zaten başvurdun.'], 409);
    }

    jsonResponse(['message' => 'Başvurun alındı.'], 201);
}

function handleGetQuestions(PDO $pdo): void
{
    $user = currentUser($pdo);
    $userId = $user ? (int) $user['id'] : 0;

    $qStmt = $pdo->query(
        'SELECT q.id, q.user_id, q.title, q.body, q.created_at, u.name AS user_name
         FROM questions q
         JOIN users u ON u.id = q.user_id
         ORDER BY q.created_at DESC'
    );
    $questions = $qStmt->fetchAll();

    $aStmt = $pdo->prepare(
        'SELECT a.id, a.question_id, a.user_id, a.body, a.created_at, u.name AS user_name,
                (SELECT COUNT(*) FROM answer_likes al WHERE al.answer_id = a.id) AS like_count,
                EXISTS(SELECT 1 FROM answer_likes al WHERE al.answer_id = a.id AND al.user_id = ?) AS liked_by_me
         FROM answers a
         JOIN users u ON u.id = a.user_id
         WHERE a.question_id = ?
         ORDER BY a.created_at ASC'
    );

    foreach ($questions as &$question) {
        $question['id'] = (int) $question['id'];
        $question['user_id'] = (int) $question['user_id'];
        $aStmt->execute([$userId, $question['id']]);
        $answers = $aStmt->fetchAll();
        foreach ($answers as &$answer) {
            $answer['id'] = (int) $answer['id'];
            $answer['question_id'] = (int) $answer['question_id'];
            $answer['user_id'] = (int) $answer['user_id'];
            $answer['like_count'] = (int) $answer['like_count'];
            $answer['liked_by_me'] = (bool) $answer['liked_by_me'];
        }
        unset($answer);
        $question['answers'] = $answers;
    }
    unset($question);

    jsonResponse(['questions' => $questions]);
}

function handleCreateQuestion(PDO $pdo): void
{
    $user = requireUser($pdo);
    $body = readJsonBody();
    $title = clampString((string) ($body['title'] ?? ''), 100);
    $text = clampString((string) ($body['body'] ?? ''), 500);

    if ($title === '' || $text === '') {
        jsonResponse(['error' => 'Başlık ve soru metni zorunlu.'], 400);
    }

    $stmt = $pdo->prepare('INSERT INTO questions (user_id, title, body) VALUES (?, ?, ?)');
    $stmt->execute([(int) $user['id'], $title, $text]);

    jsonResponse([
        'question' => [
            'id' => (int) $pdo->lastInsertId(),
            'user_id' => (int) $user['id'],
            'user_name' => $user['name'],
            'title' => $title,
            'body' => $text,
            'created_at' => date('Y-m-d H:i:s'),
            'answers' => [],
        ],
    ], 201);
}

function handleCreateAnswer(PDO $pdo, int $questionId): void
{
    $user = requireUser($pdo);
    $body = readJsonBody();
    $text = clampString((string) ($body['body'] ?? ''), 500);

    if ($text === '') {
        jsonResponse(['error' => 'Cevap metni zorunlu.'], 400);
    }

    $check = $pdo->prepare('SELECT id FROM questions WHERE id = ?');
    $check->execute([$questionId]);
    if (!$check->fetch()) {
        jsonResponse(['error' => 'Soru bulunamadı.'], 404);
    }

    $stmt = $pdo->prepare('INSERT INTO answers (question_id, user_id, body) VALUES (?, ?, ?)');
    $stmt->execute([$questionId, (int) $user['id'], $text]);
    $id = (int) $pdo->lastInsertId();

    jsonResponse([
        'answer' => [
            'id' => $id,
            'question_id' => $questionId,
            'user_id' => (int) $user['id'],
            'user_name' => $user['name'],
            'body' => $text,
            'created_at' => date('Y-m-d H:i:s'),
            'like_count' => 0,
            'liked_by_me' => false,
        ],
    ], 201);
}

function handleToggleLike(PDO $pdo, int $answerId): void
{
    $user = requireUser($pdo);

    $check = $pdo->prepare('SELECT id FROM answers WHERE id = ?');
    $check->execute([$answerId]);
    if (!$check->fetch()) {
        jsonResponse(['error' => 'Cevap bulunamadı.'], 404);
    }

    $exists = $pdo->prepare('SELECT 1 FROM answer_likes WHERE answer_id = ? AND user_id = ?');
    $exists->execute([$answerId, (int) $user['id']]);

    if ($exists->fetch()) {
        $del = $pdo->prepare('DELETE FROM answer_likes WHERE answer_id = ? AND user_id = ?');
        $del->execute([$answerId, (int) $user['id']]);
        $liked = false;
    } else {
        $ins = $pdo->prepare('INSERT INTO answer_likes (answer_id, user_id) VALUES (?, ?)');
        $ins->execute([$answerId, (int) $user['id']]);
        $liked = true;
    }

    $countStmt = $pdo->prepare('SELECT COUNT(*) FROM answer_likes WHERE answer_id = ?');
    $countStmt->execute([$answerId]);

    jsonResponse([
        'liked' => $liked,
        'like_count' => (int) $countStmt->fetchColumn(),
    ]);
}

function handleGetClinics(PDO $pdo): void
{
    $lat = isset($_GET['lat']) ? (float) $_GET['lat'] : null;
    $lng = isset($_GET['lng']) ? (float) $_GET['lng'] : null;
    $hasLocation = $lat !== null && $lng !== null && is_finite($lat) && is_finite($lng);

    $rows = $pdo->query('SELECT * FROM clinics ORDER BY id ASC')->fetchAll();
    $clinics = [];

    foreach ($rows as $row) {
        $hours = json_decode((string) $row['open_hours'], true);
        $clinic = [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'lat' => (float) $row['lat'],
            'lng' => (float) $row['lng'],
            'phone' => $row['phone'],
            'address' => $row['address'],
            'open_hours' => is_array($hours) ? $hours : [],
            'is_24h' => (bool) $row['is_24h'],
            'distance_km' => null,
        ];
        if ($hasLocation) {
            $clinic['distance_km'] = round(haversineKm($lat, $lng, $clinic['lat'], $clinic['lng']), 2);
        }
        $clinics[] = $clinic;
    }

    if ($hasLocation) {
        usort($clinics, static function (array $a, array $b): int {
            return ($a['distance_km'] ?? 0) <=> ($b['distance_km'] ?? 0);
        });
    }

    jsonResponse(['clinics' => $clinics]);
}

function handleGetProducts(PDO $pdo): void
{
    $rows = $pdo->query('SELECT * FROM products ORDER BY id ASC')->fetchAll();
    $products = [];
    foreach ($rows as $row) {
        $products[] = normalizeProductRow($row);
    }
    jsonResponse(['products' => $products]);
}

function handleGetStats(PDO $pdo): void
{
    $availablePets = (int) $pdo->query(
        "SELECT COUNT(*) FROM pets WHERE status = 'available'"
    )->fetchColumn();
    $questions = (int) $pdo->query('SELECT COUNT(*) FROM questions')->fetchColumn();
    $applications = (int) $pdo->query('SELECT COUNT(*) FROM adoption_requests')->fetchColumn();

    jsonResponse([
        'available_pets' => $availablePets,
        'questions' => $questions,
        'applications' => $applications,
    ]);
}

/** @return list<array<string, mixed>> */
function fetchOrderItems(PDO $pdo, int $orderId): array
{
    $stmt = $pdo->prepare(
        'SELECT id, order_id, product_id, bundle_id, name, unit_price_kurus, qty,
                list_price_kurus, discount_kurus
         FROM order_items WHERE order_id = ? ORDER BY id ASC'
    );
    $stmt->execute([$orderId]);
    $items = [];
    foreach ($stmt->fetchAll() as $row) {
        $unit = (int) $row['unit_price_kurus'];
        $list = isset($row['list_price_kurus']) && $row['list_price_kurus'] !== null
            ? (int) $row['list_price_kurus']
            : $unit;
        $items[] = [
            'id' => (int) $row['id'],
            'order_id' => (int) $row['order_id'],
            'product_id' => $row['product_id'] !== null ? (int) $row['product_id'] : null,
            'bundle_id' => isset($row['bundle_id']) && $row['bundle_id'] !== null
                ? (int) $row['bundle_id'] : null,
            'name' => (string) $row['name'],
            'unit_price_kurus' => $unit,
            'list_price_kurus' => $list,
            'discount_kurus' => (int) ($row['discount_kurus'] ?? 0),
            'qty' => (int) $row['qty'],
        ];
    }
    return $items;
}

/** @param array<string, mixed> $row */
function normalizeOrderRow(PDO $pdo, array $row, bool $withMeta = false): array
{
    $order = [
        'id' => (int) $row['id'],
        'user_id' => (int) $row['user_id'],
        'status' => (string) $row['status'],
        'payment_method' => (string) $row['payment_method'],
        'total_kurus' => (int) $row['total_kurus'],
        'shipping_kurus' => (int) $row['shipping_kurus'],
        'discount_total_kurus' => (int) ($row['discount_total_kurus'] ?? 0),
        'coupon_code' => isset($row['coupon_code']) && $row['coupon_code'] !== ''
            ? (string) $row['coupon_code'] : null,
        'name' => (string) $row['name'],
        'phone' => (string) $row['phone'],
        'city' => (string) $row['city'],
        'district' => (string) $row['district'],
        'address' => (string) $row['address'],
        'note' => (string) $row['note'],
        'created_at' => (string) $row['created_at'],
        'items' => fetchOrderItems($pdo, (int) $row['id']),
    ];

    if ($withMeta) {
        $cfg = appConfig();
        $order['estimated_delivery'] = (string) ($cfg['estimated_delivery'] ?? '[BURAYA YAZ]');
        if ($order['payment_method'] === 'bank_transfer') {
            $order['iban'] = (string) ($cfg['iban'] ?? '[BURAYA YAZ]');
        }
    }

    return $order;
}

function handleCreateOrder(PDO $pdo): void
{
    $user = requireUser($pdo);
    $body = readJsonBody();

    $paymentMethod = (string) ($body['payment_method'] ?? '');
    if (!in_array($paymentMethod, ['cash_on_delivery', 'bank_transfer'], true)) {
        jsonResponse(['error' => 'Geçerli bir ödeme yöntemi seç.'], 400);
    }

    $name = clampString((string) ($body['name'] ?? ''), 100);
    $phone = clampString((string) ($body['phone'] ?? ''), 30);
    $city = clampString((string) ($body['city'] ?? ''), 60);
    $district = clampString((string) ($body['district'] ?? ''), 60);
    $address = clampString((string) ($body['address'] ?? ''), 500);
    $note = clampString((string) ($body['note'] ?? ''), 500);

    if ($name === '') {
        jsonResponse(['error' => 'Ad soyad zorunludur.'], 400);
    }
    if ($phone === '' || !preg_match('/^[0-9+\s()-]{10,30}$/', $phone)) {
        jsonResponse(['error' => 'Geçerli bir telefon numarası gir.'], 400);
    }
    if ($city === '') {
        jsonResponse(['error' => 'İl zorunludur.'], 400);
    }
    if ($district === '') {
        jsonResponse(['error' => 'İlçe zorunludur.'], 400);
    }
    $addressLen = function_exists('mb_strlen') ? mb_strlen($address) : strlen($address);
    if ($address === '' || $addressLen < 10) {
        jsonResponse(['error' => 'Açık adres en az 10 karakter olmalı.'], 400);
    }

    $rawItems = is_array($body['items'] ?? null) ? $body['items'] : [];
    $rawBundles = is_array($body['bundles'] ?? null) ? $body['bundles'] : [];
    $coupon = isset($body['coupon']) ? (string) $body['coupon'] : null;

    // Fiyat/toplam istemciden alınmaz — quoteCart hesaplar.
    $quote = quoteCart($pdo, $rawItems, $rawBundles, $coupon, true);

    try {
        $pdo->beginTransaction();

        if ($quote['coupon_id'] !== null) {
            if (!consumeCoupon($pdo, (int) $quote['coupon_id'])) {
                $pdo->rollBack();
                jsonResponse(['error' => 'Bu kuponun kullanım hakkı bitmiş.'], 400);
            }
        }

        $ins = $pdo->prepare(
            'INSERT INTO orders (
                user_id, status, payment_method, total_kurus, shipping_kurus,
                discount_total_kurus, coupon_code,
                name, phone, city, district, address, note
             ) VALUES (?, \'pending\', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->execute([
            (int) $user['id'],
            $paymentMethod,
            (int) $quote['total_kurus'],
            (int) $quote['shipping_kurus'],
            (int) $quote['discount_total_kurus'],
            $quote['coupon_code'],
            $name,
            $phone,
            $city,
            $district,
            $address,
            $note,
        ]);
        $orderId = (int) $pdo->lastInsertId();

        $itemIns = $pdo->prepare(
            'INSERT INTO order_items (
                order_id, product_id, bundle_id, name, unit_price_kurus, qty,
                list_price_kurus, discount_kurus
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($quote['lines'] as $line) {
            $itemIns->execute([
                $orderId,
                $line['product_id'],
                $line['bundle_id'],
                $line['name'],
                (int) $line['unit_price_kurus'],
                (int) $line['qty'],
                (int) $line['list_price_kurus'],
                (int) $line['discount_kurus'],
            ]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        jsonResponse(['error' => 'Sipariş kaydedilemedi.'], 500);
    }

    $get = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $get->execute([$orderId]);
    $order = $get->fetch();
    jsonResponse(['order' => normalizeOrderRow($pdo, $order, true)], 201);
}

function handleCartQuote(PDO $pdo): void
{
    $body = readJsonBody();
    $rawItems = is_array($body['items'] ?? null) ? $body['items'] : [];
    $rawBundles = is_array($body['bundles'] ?? null) ? $body['bundles'] : [];
    $coupon = isset($body['coupon']) ? (string) $body['coupon'] : null;
    $quote = quoteCart($pdo, $rawItems, $rawBundles, $coupon, false);
    unset($quote['coupon_id']);
    jsonResponse($quote);
}

/**
 * @param array<string, mixed> $row
 * @return array<string, mixed>|null Pasif / süresi geçmişse null
 */
function formatPublicBundle(PDO $pdo, array $row, bool $requireOpenWindow = true): ?array
{
    $starts = isset($row['starts_at']) && $row['starts_at'] !== '' ? (string) $row['starts_at'] : null;
    $ends = isset($row['ends_at']) && $row['ends_at'] !== '' ? (string) $row['ends_at'] : null;
    $active = (int) ($row['active'] ?? 0) === 1;
    if (!$active) {
        return null;
    }
    if ($requireOpenWindow && !bundleWindowOpen($starts, $ends, pricingNow())) {
        return null;
    }

    $itemStmt = $pdo->prepare(
        'SELECT bi.qty, p.id AS product_id, p.name, p.photo, p.price, p.price_kurus
         FROM bundle_items bi
         JOIN products p ON p.id = bi.product_id
         WHERE bi.bundle_id = ?
         ORDER BY bi.id ASC'
    );
    $itemStmt->execute([(int) $row['id']]);
    $contents = [];
    $listSum = 0;
    foreach ($itemStmt->fetchAll() as $ci) {
        $list = isset($ci['price_kurus']) && $ci['price_kurus'] !== null
            ? (int) $ci['price_kurus']
            : (int) round(((float) $ci['price']) * 100);
        $qty = (int) $ci['qty'];
        $listSum += $list * $qty;
        $contents[] = [
            'product_id' => (int) $ci['product_id'],
            'name' => (string) $ci['name'],
            'qty' => $qty,
            'photo' => isset($ci['photo']) && $ci['photo'] !== '' ? (string) $ci['photo'] : null,
            'list_price_kurus' => $list,
        ];
    }
    $price = (int) $row['price_kurus'];
    return [
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'description' => (string) $row['description'],
        'photo' => isset($row['photo']) && $row['photo'] !== '' ? (string) $row['photo'] : null,
        'price_kurus' => $price,
        'list_total_kurus' => $listSum,
        'savings_kurus' => max(0, $listSum - $price),
        'sale_percent' => salePercent($listSum, $price),
        'starts_at' => $starts,
        'ends_at' => $ends,
        'items' => $contents,
    ];
}

function handleGetBundles(PDO $pdo): void
{
    $rows = $pdo->query(
        'SELECT * FROM bundles WHERE active = 1 ORDER BY id DESC'
    )->fetchAll();
    $bundles = [];
    foreach ($rows as $row) {
        $formatted = formatPublicBundle($pdo, $row, true);
        if ($formatted !== null) {
            $bundles[] = $formatted;
        }
    }

    jsonResponse(['bundles' => $bundles]);
}

function handleGetBundle(PDO $pdo, int $bundleId): void
{
    $stmt = $pdo->prepare('SELECT * FROM bundles WHERE id = ?');
    $stmt->execute([$bundleId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonResponse(['error' => 'Paket bulunamadı.'], 404);
    }
    $formatted = formatPublicBundle($pdo, $row, true);
    if ($formatted === null) {
        jsonResponse(['error' => 'Bu paket artık aktif değil.'], 404);
    }
    jsonResponse(['bundle' => $formatted]);
}

function handleListOrders(PDO $pdo): void
{
    $user = requireUser($pdo);
    $stmt = $pdo->prepare(
        'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC'
    );
    $stmt->execute([(int) $user['id']]);
    $orders = [];
    foreach ($stmt->fetchAll() as $row) {
        $orders[] = normalizeOrderRow($pdo, $row, false);
    }
    jsonResponse(['orders' => $orders]);
}

function handleGetOrder(PDO $pdo, int $orderId): void
{
    $user = requireUser($pdo);
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$orderId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonResponse(['error' => 'Sipariş bulunamadı.'], 404);
    }
    if ((int) $row['user_id'] !== (int) $user['id']) {
        jsonResponse(['error' => 'Bu siparişi görüntüleme yetkin yok.'], 403);
    }
    jsonResponse(['order' => normalizeOrderRow($pdo, $row, true)]);
}

function handleAdminProductSale(PDO $pdo, int $productId): void
{
    requireAdmin($pdo);
    $body = readJsonBody();
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt->execute([$productId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonResponse(['error' => 'Ürün bulunamadı.'], 404);
    }

    $clear = !empty($body['clear']);
    if ($clear) {
        $pdo->prepare(
            'UPDATE products SET sale_price_kurus = NULL, sale_starts_at = NULL, sale_ends_at = NULL WHERE id = ?'
        )->execute([$productId]);
        $get = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $get->execute([$productId]);
        jsonResponse(['product' => normalizeProductRow($get->fetch())]);
    }

    $sale = isset($body['sale_price_kurus']) ? (int) $body['sale_price_kurus'] : null;
    $starts = isset($body['sale_starts_at']) ? clampString((string) $body['sale_starts_at'], 32) : null;
    $ends = isset($body['sale_ends_at']) ? clampString((string) $body['sale_ends_at'], 32) : null;
    if ($sale === null || $sale < 0) {
        jsonResponse(['error' => 'İndirimli fiyat zorunlu.'], 400);
    }
    $list = isset($row['price_kurus']) ? (int) $row['price_kurus'] : (int) round(((float) $row['price']) * 100);
    if ($sale >= $list) {
        jsonResponse(['error' => 'İndirimli fiyat normal fiyattan küçük olmalı.'], 400);
    }
    if ($starts && $ends && $ends <= $starts) {
        jsonResponse(['error' => 'Bitiş tarihi başlangıçtan sonra olmalı.'], 400);
    }

    $pdo->prepare(
        'UPDATE products SET sale_price_kurus = ?, sale_starts_at = ?, sale_ends_at = ? WHERE id = ?'
    )->execute([$sale, $starts ?: null, $ends ?: null, $productId]);
    $get = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $get->execute([$productId]);
    jsonResponse(['product' => normalizeProductRow($get->fetch())]);
}

function handleAdminListBundles(PDO $pdo): void
{
    requireAdmin($pdo);
    $rows = $pdo->query('SELECT * FROM bundles ORDER BY id DESC')->fetchAll();
    $itemStmt = $pdo->prepare(
        'SELECT bi.product_id, bi.qty, p.name FROM bundle_items bi
         JOIN products p ON p.id = bi.product_id WHERE bi.bundle_id = ?'
    );
    $out = [];
    foreach ($rows as $row) {
        $itemStmt->execute([(int) $row['id']]);
        $items = [];
        foreach ($itemStmt->fetchAll() as $ci) {
            $items[] = [
                'product_id' => (int) $ci['product_id'],
                'qty' => (int) $ci['qty'],
                'name' => (string) $ci['name'],
            ];
        }
        $out[] = [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'description' => (string) $row['description'],
            'photo' => $row['photo'] ?: null,
            'price_kurus' => (int) $row['price_kurus'],
            'active' => (bool) $row['active'],
            'starts_at' => $row['starts_at'] ?: null,
            'ends_at' => $row['ends_at'] ?: null,
            'items' => $items,
        ];
    }
    jsonResponse(['bundles' => $out]);
}

function handleAdminCreateBundle(PDO $pdo): void
{
    requireAdmin($pdo);
    $body = readJsonBody();
    $name = clampString((string) ($body['name'] ?? ''), 100);
    $description = clampString((string) ($body['description'] ?? ''), 500);
    $price = (int) ($body['price_kurus'] ?? 0);
    $starts = isset($body['starts_at']) ? clampString((string) $body['starts_at'], 32) : null;
    $ends = isset($body['ends_at']) ? clampString((string) $body['ends_at'], 32) : null;
    $items = is_array($body['items'] ?? null) ? $body['items'] : [];

    if ($name === '') {
        jsonResponse(['error' => 'Paket adı zorunlu.'], 400);
    }
    if ($price < 1) {
        jsonResponse(['error' => 'Paket fiyatı geçersiz.'], 400);
    }
    if ($starts && $ends && $ends <= $starts) {
        jsonResponse(['error' => 'Bitiş tarihi başlangıçtan sonra olmalı.'], 400);
    }
    if (count($items) < 1) {
        jsonResponse(['error' => 'Pakete en az bir ürün ekle.'], 400);
    }

    $listSum = 0;
    $normalized = [];
    foreach ($items as $item) {
        if (!is_array($item)) {
            jsonResponse(['error' => 'Geçersiz paket kalemi.'], 400);
        }
        $pid = (int) ($item['product_id'] ?? 0);
        $qty = (int) ($item['qty'] ?? 0);
        if ($pid < 1 || $qty < 1 || $qty > 10) {
            jsonResponse(['error' => 'Paket ürün/adet geçersiz.'], 400);
        }
        $p = $pdo->prepare('SELECT price_kurus, price FROM products WHERE id = ?');
        $p->execute([$pid]);
        $prow = $p->fetch();
        if (!$prow) {
            jsonResponse(['error' => 'Paket ürünü bulunamadı.'], 400);
        }
        $list = isset($prow['price_kurus']) ? (int) $prow['price_kurus'] : (int) round(((float) $prow['price']) * 100);
        $listSum += $list * $qty;
        $normalized[] = ['product_id' => $pid, 'qty' => $qty];
    }
    if ($price >= $listSum) {
        jsonResponse(['error' => 'Paket avantajlı değil: fiyat, ürünlerin normal toplamından küçük olmalı.'], 400);
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'INSERT INTO bundles (name, description, photo, price_kurus, active, starts_at, ends_at)
             VALUES (?, ?, NULL, ?, 1, ?, ?)'
        )->execute([$name, $description, $price, $starts ?: null, $ends ?: null]);
        $id = (int) $pdo->lastInsertId();
        $ins = $pdo->prepare('INSERT INTO bundle_items (bundle_id, product_id, qty) VALUES (?, ?, ?)');
        foreach ($normalized as $n) {
            $ins->execute([$id, $n['product_id'], $n['qty']]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        jsonResponse(['error' => 'Paket kaydedilemedi.'], 500);
    }
    jsonResponse(['id' => $id, 'message' => 'Paket oluşturuldu.'], 201);
}

function handleAdminUpdateBundle(PDO $pdo, int $bundleId): void
{
    requireAdmin($pdo);
    $body = readJsonBody();
    $stmt = $pdo->prepare('SELECT id FROM bundles WHERE id = ?');
    $stmt->execute([$bundleId]);
    if (!$stmt->fetch()) {
        jsonResponse(['error' => 'Paket bulunamadı.'], 404);
    }

    if (array_key_exists('active', $body)) {
        $active = $body['active'] ? 1 : 0;
        $pdo->prepare('UPDATE bundles SET active = ? WHERE id = ?')->execute([$active, $bundleId]);
    }

    if (isset($body['name']) || isset($body['price_kurus']) || isset($body['description'])) {
        $name = isset($body['name']) ? clampString((string) $body['name'], 100) : null;
        $description = isset($body['description']) ? clampString((string) $body['description'], 500) : null;
        $price = isset($body['price_kurus']) ? (int) $body['price_kurus'] : null;
        $starts = array_key_exists('starts_at', $body)
            ? clampString((string) ($body['starts_at'] ?? ''), 32) : null;
        $ends = array_key_exists('ends_at', $body)
            ? clampString((string) ($body['ends_at'] ?? ''), 32) : null;

        if ($price !== null) {
            $sumStmt = $pdo->prepare(
                'SELECT SUM(
                    bi.qty * COALESCE(p.price_kurus, CAST(ROUND(p.price * 100) AS INTEGER))
                 ) AS s
                 FROM bundle_items bi JOIN products p ON p.id = bi.product_id
                 WHERE bi.bundle_id = ?'
            );
            $sumStmt->execute([$bundleId]);
            $listSum = (int) $sumStmt->fetchColumn();
            if ($price >= $listSum) {
                jsonResponse(['error' => 'Paket avantajlı değil: fiyat, ürünlerin normal toplamından küçük olmalı.'], 400);
            }
        }

        $cur = $pdo->prepare('SELECT * FROM bundles WHERE id = ?');
        $cur->execute([$bundleId]);
        $row = $cur->fetch();
        $pdo->prepare(
            'UPDATE bundles SET name = ?, description = ?, price_kurus = ?, starts_at = ?, ends_at = ? WHERE id = ?'
        )->execute([
            $name ?? $row['name'],
            $description ?? $row['description'],
            $price ?? (int) $row['price_kurus'],
            $starts !== null ? ($starts !== '' ? $starts : null) : $row['starts_at'],
            $ends !== null ? ($ends !== '' ? $ends : null) : $row['ends_at'],
            $bundleId,
        ]);
    }

    jsonResponse(['message' => 'Paket güncellendi.']);
}

function handleAdminListCoupons(PDO $pdo): void
{
    requireAdmin($pdo);
    $rows = $pdo->query('SELECT * FROM coupons ORDER BY id DESC')->fetchAll();
    $out = [];
    foreach ($rows as $row) {
        $out[] = [
            'id' => (int) $row['id'],
            'code' => (string) $row['code'],
            'type' => (string) $row['type'],
            'value' => (int) $row['value'],
            'min_cart_kurus' => (int) $row['min_cart_kurus'],
            'max_uses' => $row['max_uses'] !== null ? (int) $row['max_uses'] : null,
            'used_count' => (int) $row['used_count'],
            'expires_at' => $row['expires_at'] ?: null,
            'active' => (bool) $row['active'],
        ];
    }
    jsonResponse(['coupons' => $out]);
}

function handleAdminCreateCoupon(PDO $pdo): void
{
    requireAdmin($pdo);
    $body = readJsonBody();
    $code = mb_strtoupper(clampString((string) ($body['code'] ?? ''), 40), 'UTF-8');
    $type = (string) ($body['type'] ?? '');
    $value = (int) ($body['value'] ?? 0);
    $minCart = (int) ($body['min_cart_kurus'] ?? 0);
    $maxUses = array_key_exists('max_uses', $body) && $body['max_uses'] !== null && $body['max_uses'] !== ''
        ? (int) $body['max_uses'] : null;
    $expires = isset($body['expires_at']) ? clampString((string) $body['expires_at'], 32) : null;

    if ($code === '') {
        jsonResponse(['error' => 'Kupon kodu zorunlu.'], 400);
    }
    if (!in_array($type, ['percent', 'fixed'], true)) {
        jsonResponse(['error' => 'Kupon türü percent veya fixed olmalı.'], 400);
    }
    if ($type === 'percent' && ($value < 1 || $value > 100)) {
        jsonResponse(['error' => 'Yüzde kupon 1–100 arası olmalı.'], 400);
    }
    if ($type === 'fixed' && $value < 1) {
        jsonResponse(['error' => 'Sabit indirim tutarı geçersiz.'], 400);
    }

    try {
        $pdo->prepare(
            'INSERT INTO coupons (code, type, value, min_cart_kurus, max_uses, used_count, expires_at, active)
             VALUES (?, ?, ?, ?, ?, 0, ?, 1)'
        )->execute([$code, $type, $value, max(0, $minCart), $maxUses, $expires ?: null]);
    } catch (Throwable $e) {
        jsonResponse(['error' => 'Bu kupon kodu zaten var veya kaydedilemedi.'], 409);
    }
    jsonResponse(['message' => 'Kupon oluşturuldu.', 'code' => $code], 201);
}

function handleAdminUpdateCoupon(PDO $pdo, int $couponId): void
{
    requireAdmin($pdo);
    $body = readJsonBody();
    $stmt = $pdo->prepare('SELECT id FROM coupons WHERE id = ?');
    $stmt->execute([$couponId]);
    if (!$stmt->fetch()) {
        jsonResponse(['error' => 'Kupon bulunamadı.'], 404);
    }
    if (!array_key_exists('active', $body)) {
        jsonResponse(['error' => 'Güncellenecek alan yok.'], 400);
    }
    $pdo->prepare('UPDATE coupons SET active = ? WHERE id = ?')
        ->execute([$body['active'] ? 1 : 0, $couponId]);
    jsonResponse(['message' => 'Kupon güncellendi.']);
}
