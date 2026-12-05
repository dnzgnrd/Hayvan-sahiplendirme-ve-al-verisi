<?php
declare(strict_types=1);

/**
 * Sipariş / kargo ayarları.
 * [BURAYA YAZ] işaretli alanları kendi değerlerinle değiştir.
 */
return [
    // Sabit kargo ücreti (kuruş). Örn. 49,90 TL = 4990
    'shipping_flat_kurus' => 4990, // [BURAYA YAZ]

    // Bu tutarın (kuruş) üstünde kargo ücretsiz. Örn. 500 TL = 50000
    'shipping_free_above_kurus' => 50000, // [BURAYA YAZ]

    // Havale/EFT IBAN
    'iban' => '[BURAYA YAZ]',

    // Sipariş onayındaki tahmini teslimat metni
    'estimated_delivery' => '[BURAYA YAZ]',
];
