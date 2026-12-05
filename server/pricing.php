<?php
declare(strict_types=1);

/**
 * Tek fiyat hesabı — sepet özeti ve sipariş için.
 * İstemciden gelen fiyat/toplam yok sayılır.
 */

function pricingNow(): DateTimeImmutable
{
    return new DateTimeImmutable('now', new DateTimeZone('Europe/Istanbul'));
}

function pricingNowSql(): string
{
    return pricingNow()->format('Y-m-d H:i:s');
}

function isSaleActive(?int $salePrice, ?string $startsAt, ?string $endsAt, ?DateTimeImmutable $now = null): bool
{
    if ($salePrice === null || $salePrice < 0) {
        return false;
    }
    $now = $now ?? pricingNow();
    if ($startsAt !== null && $startsAt !== '') {
        try {
            $start = new DateTimeImmutable($startsAt, new DateTimeZone('Europe/Istanbul'));
            if ($now < $start) {
                return false;
            }
        } catch (Throwable $e) {
            return false;
        }
    }
    if ($endsAt !== null && $endsAt !== '') {
        try {
            $end = new DateTimeImmutable($endsAt, new DateTimeZone('Europe/Istanbul'));
            if ($now > $end) {
                return false;
            }
        } catch (Throwable $e) {
            return false;
        }
    }
    return true;
}

function salePercent(int $listKurus, int $saleKurus): int
{
    if ($listKurus <= 0 || $saleKurus >= $listKurus) {
        return 0;
    }
    return (int) round((($listKurus - $saleKurus) / $listKurus) * 100);
}

/**
 * @param array<string, mixed> $row
 * @return array{list:int,unit:int,discount:int,percent:int,on_sale:bool,sale_ends_at:?string}
 */
function productEffectivePrice(array $row, ?DateTimeImmutable $now = null): array
{
    $list = isset($row['price_kurus']) && $row['price_kurus'] !== null && $row['price_kurus'] !== ''
        ? (int) $row['price_kurus']
        : (int) round(((float) ($row['price'] ?? 0)) * 100);

    $saleRaw = $row['sale_price_kurus'] ?? null;
    $sale = $saleRaw === null || $saleRaw === '' ? null : (int) $saleRaw;
    $starts = isset($row['sale_starts_at']) && $row['sale_starts_at'] !== ''
        ? (string) $row['sale_starts_at']
        : null;
    $ends = isset($row['sale_ends_at']) && $row['sale_ends_at'] !== ''
        ? (string) $row['sale_ends_at']
        : null;

    $onSale = $sale !== null
        && $sale < $list
        && isSaleActive($sale, $starts, $ends, $now);

    if ($onSale) {
        return [
            'list' => $list,
            'unit' => $sale,
            'discount' => $list - $sale,
            'percent' => salePercent($list, $sale),
            'on_sale' => true,
            'sale_ends_at' => $ends,
        ];
    }

    return [
        'list' => $list,
        'unit' => $list,
        'discount' => 0,
        'percent' => 0,
        'on_sale' => false,
        'sale_ends_at' => null,
    ];
}

function enforceCouponRateLimit(): void
{
    $window = 60;
    $max = 10;
    $now = time();
    if (!isset($_SESSION['coupon_attempts']) || !is_array($_SESSION['coupon_attempts'])) {
        $_SESSION['coupon_attempts'] = [];
    }
    $attempts = array_values(array_filter(
        $_SESSION['coupon_attempts'],
        static fn ($t) => is_int($t) && ($now - $t) < $window
    ));
    if (count($attempts) >= $max) {
        jsonResponse(['error' => 'Çok fazla kupon denemesi. Bir dakika sonra tekrar dene.'], 429);
    }
    $attempts[] = $now;
    $_SESSION['coupon_attempts'] = $attempts;
}

/**
 * @param list<array{product_id?:mixed,qty?:mixed}> $rawItems
 * @param list<array{bundle_id?:mixed,qty?:mixed}> $rawBundles
 * @return array{
 *   lines: list<array<string,mixed>>,
 *   merchandise_kurus: int,
 *   list_total_kurus: int,
 *   line_discount_kurus: int,
 *   coupon_code: ?string,
 *   coupon_discount_kurus: int,
 *   discount_total_kurus: int,
 *   shipping_kurus: int,
 *   total_kurus: int,
 *   savings_kurus: int,
 *   coupon_id: ?int,
 *   coupon_error: ?string
 * }
 */
function quoteCart(PDO $pdo, array $rawItems, array $rawBundles, ?string $couponCode, bool $strictCoupon = false): array
{
    $now = pricingNow();
    $lines = [];
    $merchandise = 0;
    $listTotal = 0;
    $lineDiscount = 0;

    // --- ürünler ---
    $qtyByProduct = [];
    foreach ($rawItems as $item) {
        if (!is_array($item)) {
            jsonResponse(['error' => 'Geçersiz sepet kalemi.'], 400);
        }
        $productId = (int) ($item['product_id'] ?? 0);
        $qty = (int) ($item['qty'] ?? 0);
        if ($productId < 1) {
            jsonResponse(['error' => 'Geçersiz ürün.'], 400);
        }
        if ($qty < 1 || $qty > 10) {
            jsonResponse(['error' => 'Her ürün için adet 1 ile 10 arasında olmalı.'], 400);
        }
        $qtyByProduct[$productId] = ($qtyByProduct[$productId] ?? 0) + $qty;
        if ($qtyByProduct[$productId] > 10) {
            jsonResponse(['error' => 'Aynı üründen en fazla 10 adet sipariş edilebilir.'], 400);
        }
    }

    if (count($qtyByProduct) > 0) {
        $placeholders = implode(',', array_fill(0, count($qtyByProduct), '?'));
        $ids = array_map('intval', array_keys($qtyByProduct));
        $stmt = $pdo->prepare("SELECT * FROM products WHERE id IN ($placeholders)");
        $stmt->execute($ids);
        $found = $stmt->fetchAll();
        if (count($found) !== count($ids)) {
            jsonResponse(['error' => 'Sepetteki bazı ürünler artık yok.'], 400);
        }
        foreach ($found as $row) {
            $id = (int) $row['id'];
            $qty = $qtyByProduct[$id];
            $price = productEffectivePrice($row, $now);
            $lineDisc = $price['discount'] * $qty;
            $lineTotal = $price['unit'] * $qty;
            $listLine = $price['list'] * $qty;
            $merchandise += $lineTotal;
            $listTotal += $listLine;
            $lineDiscount += $lineDisc;
            $lines[] = [
                'kind' => 'product',
                'product_id' => $id,
                'bundle_id' => null,
                'name' => (string) $row['name'],
                'photo' => isset($row['photo']) && $row['photo'] !== '' ? (string) $row['photo'] : null,
                'qty' => $qty,
                'list_price_kurus' => $price['list'],
                'unit_price_kurus' => $price['unit'],
                'discount_kurus' => $price['discount'],
                'line_discount_kurus' => $lineDisc,
                'line_total_kurus' => $lineTotal,
                'sale_percent' => $price['percent'],
                'on_sale' => $price['on_sale'],
                'contents' => null,
            ];
        }
    }

    // --- paketler ---
    $qtyByBundle = [];
    foreach ($rawBundles as $item) {
        if (!is_array($item)) {
            jsonResponse(['error' => 'Geçersiz paket kalemi.'], 400);
        }
        $bundleId = (int) ($item['bundle_id'] ?? 0);
        $qty = (int) ($item['qty'] ?? 0);
        if ($bundleId < 1) {
            jsonResponse(['error' => 'Geçersiz paket.'], 400);
        }
        if ($qty < 1 || $qty > 10) {
            jsonResponse(['error' => 'Her paket için adet 1 ile 10 arasında olmalı.'], 400);
        }
        $qtyByBundle[$bundleId] = ($qtyByBundle[$bundleId] ?? 0) + $qty;
        if ($qtyByBundle[$bundleId] > 10) {
            jsonResponse(['error' => 'Aynı paketten en fazla 10 adet sipariş edilebilir.'], 400);
        }
    }

    if (count($qtyByBundle) > 0) {
        $placeholders = implode(',', array_fill(0, count($qtyByBundle), '?'));
        $ids = array_map('intval', array_keys($qtyByBundle));
        $stmt = $pdo->prepare(
            "SELECT * FROM bundles WHERE id IN ($placeholders) AND active = 1"
        );
        $stmt->execute($ids);
        $found = $stmt->fetchAll();
        if (count($found) !== count($ids)) {
            jsonResponse(['error' => 'Sepetteki bazı paketler artık yok veya pasif.'], 400);
        }

        $itemStmt = $pdo->prepare(
            'SELECT bi.qty, p.id AS product_id, p.name, p.photo, p.price, p.price_kurus,
                    p.sale_price_kurus, p.sale_starts_at, p.sale_ends_at
             FROM bundle_items bi
             JOIN products p ON p.id = bi.product_id
             WHERE bi.bundle_id = ?
             ORDER BY bi.id ASC'
        );

        foreach ($found as $bundle) {
            $bid = (int) $bundle['id'];
            $bStart = isset($bundle['starts_at']) && $bundle['starts_at'] !== ''
                ? (string) $bundle['starts_at'] : null;
            $bEnd = isset($bundle['ends_at']) && $bundle['ends_at'] !== ''
                ? (string) $bundle['ends_at'] : null;
            if (!bundleWindowOpen($bStart, $bEnd, $now)) {
                jsonResponse(['error' => 'Bu paketin kampanya süresi geçersiz.'], 400);
            }

            $qty = $qtyByBundle[$bid];
            $bundlePrice = (int) $bundle['price_kurus'];
            $itemStmt->execute([$bid]);
            $contents = [];
            $productsListSum = 0;
            foreach ($itemStmt->fetchAll() as $ci) {
                $pList = isset($ci['price_kurus']) && $ci['price_kurus'] !== null
                    ? (int) $ci['price_kurus']
                    : (int) round(((float) $ci['price']) * 100);
                $ciQty = (int) $ci['qty'];
                $productsListSum += $pList * $ciQty;
                $contents[] = [
                    'product_id' => (int) $ci['product_id'],
                    'name' => (string) $ci['name'],
                    'qty' => $ciQty,
                    'photo' => isset($ci['photo']) && $ci['photo'] !== '' ? (string) $ci['photo'] : null,
                    'list_price_kurus' => $pList,
                ];
            }
            $unitDiscount = max(0, $productsListSum - $bundlePrice);
            $lineDisc = $unitDiscount * $qty;
            $lineTotal = $bundlePrice * $qty;
            $listLine = $productsListSum * $qty;
            $merchandise += $lineTotal;
            $listTotal += $listLine;
            $lineDiscount += $lineDisc;
            $lines[] = [
                'kind' => 'bundle',
                'product_id' => null,
                'bundle_id' => $bid,
                'name' => (string) $bundle['name'],
                'photo' => isset($bundle['photo']) && $bundle['photo'] !== '' ? (string) $bundle['photo'] : null,
                'qty' => $qty,
                'list_price_kurus' => $productsListSum,
                'unit_price_kurus' => $bundlePrice,
                'discount_kurus' => $unitDiscount,
                'line_discount_kurus' => $lineDisc,
                'line_total_kurus' => $lineTotal,
                'sale_percent' => salePercent($productsListSum, $bundlePrice),
                'on_sale' => $unitDiscount > 0,
                'contents' => $contents,
                'ends_at' => $bEnd,
            ];
        }
    }

    if (count($lines) === 0) {
        jsonResponse(['error' => 'Sepet boş olamaz.'], 400);
    }

    // --- kupon ---
    $couponCodeNorm = $couponCode !== null && trim($couponCode) !== ''
        ? mb_strtoupper(trim($couponCode), 'UTF-8')
        : null;
    $couponDiscount = 0;
    $couponId = null;
    $couponError = null;
    $appliedCode = null;

    if ($couponCodeNorm !== null) {
        enforceCouponRateLimit();
        $cStmt = $pdo->prepare('SELECT * FROM coupons WHERE code = ?');
        $cStmt->execute([$couponCodeNorm]);
        $coupon = $cStmt->fetch();

        if (!$coupon) {
            $couponError = 'Bu kupon kodu bulunamadı.';
        } elseif (!(int) $coupon['active']) {
            $couponError = 'Bu kupon artık aktif değil.';
        } elseif (!empty($coupon['expires_at'])) {
            try {
                $exp = new DateTimeImmutable((string) $coupon['expires_at'], new DateTimeZone('Europe/Istanbul'));
                if ($now > $exp) {
                    $couponError = 'Bu kuponun süresi dolmuş.';
                }
            } catch (Throwable $e) {
                $couponError = 'Bu kuponun süresi dolmuş.';
            }
        }

        if ($couponError === null && $coupon) {
            $maxUses = $coupon['max_uses'] !== null && $coupon['max_uses'] !== ''
                ? (int) $coupon['max_uses']
                : null;
            if ($maxUses !== null && (int) $coupon['used_count'] >= $maxUses) {
                $couponError = 'Bu kuponun kullanım hakkı bitmiş.';
            }
        }

        if ($couponError === null && $coupon) {
            $minCart = (int) ($coupon['min_cart_kurus'] ?? 0);
            if ($merchandise < $minCart) {
                $minLabel = number_format($minCart / 100, 2, ',', '.');
                $couponError = "Bu kupon için sepet tutarı en az {$minLabel} TL olmalı.";
            }
        }

        if ($couponError !== null) {
            if ($strictCoupon) {
                jsonResponse(['error' => $couponError], 400);
            }
        } else {
            $type = (string) $coupon['type'];
            $value = (int) $coupon['value'];
            if ($type === 'percent') {
                $couponDiscount = (int) floor($merchandise * $value / 100);
            } elseif ($type === 'fixed') {
                $couponDiscount = $value;
            } else {
                if ($strictCoupon) {
                    jsonResponse(['error' => 'Geçersiz kupon türü.'], 400);
                }
                $couponError = 'Geçersiz kupon türü.';
            }
            if ($couponError === null) {
                $couponDiscount = min($couponDiscount, $merchandise);
                $couponDiscount = max(0, $couponDiscount);
                $couponId = (int) $coupon['id'];
                $appliedCode = $couponCodeNorm;
            }
        }
    }

    $afterCoupon = max(0, $merchandise - $couponDiscount);
    $shipping = calcShippingKurus($afterCoupon);
    $discountTotal = $lineDiscount + $couponDiscount;
    // indirim toplamı listeden fazla olamaz
    if ($discountTotal > $listTotal) {
        $discountTotal = $listTotal;
    }
    $total = $afterCoupon + $shipping;

    return [
        'lines' => $lines,
        'merchandise_kurus' => $merchandise,
        'list_total_kurus' => $listTotal,
        'line_discount_kurus' => $lineDiscount,
        'coupon_code' => $appliedCode,
        'coupon_discount_kurus' => $couponDiscount,
        'discount_total_kurus' => $discountTotal,
        'shipping_kurus' => $shipping,
        'total_kurus' => $total,
        'savings_kurus' => max(0, $listTotal - $afterCoupon),
        'coupon_id' => $couponId,
        'coupon_error' => $couponError,
    ];
}

function bundleWindowOpen(?string $startsAt, ?string $endsAt, DateTimeImmutable $now): bool
{
    if ($startsAt !== null && $startsAt !== '') {
        try {
            if ($now < new DateTimeImmutable($startsAt, new DateTimeZone('Europe/Istanbul'))) {
                return false;
            }
        } catch (Throwable $e) {
            return false;
        }
    }
    if ($endsAt !== null && $endsAt !== '') {
        try {
            if ($now > new DateTimeImmutable($endsAt, new DateTimeZone('Europe/Istanbul'))) {
                return false;
            }
        } catch (Throwable $e) {
            return false;
        }
    }
    return true;
}

/**
 * Sipariş transaction içinde kupon kullanımını artırır.
 * @return bool başarı
 */
function consumeCoupon(PDO $pdo, int $couponId): bool
{
    $nowSql = pricingNowSql();
    $stmt = $pdo->prepare(
        'UPDATE coupons
         SET used_count = used_count + 1
         WHERE id = ?
           AND active = 1
           AND (expires_at IS NULL OR expires_at = \'\' OR expires_at >= ?)
           AND (max_uses IS NULL OR used_count < max_uses)'
    );
    $stmt->execute([$couponId, $nowSql]);
    return $stmt->rowCount() === 1;
}
