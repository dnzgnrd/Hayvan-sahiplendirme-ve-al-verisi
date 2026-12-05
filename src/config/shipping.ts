/**
 * Kargo kuralları (kuruş cinsinden).
 * [BURAYA YAZ] alanlarını kendi değerlerinle değiştir.
 * Sunucu `server/config.php` ile aynı mantığı kullanır — istemci sadece özet gösterir;
 * gerçek ücret sunucuda hesaplanır.
 */
export const SHIPPING_CONFIG = {
  /** Sabit kargo (kuruş). Örn. 49,90 TL → 4990 */
  flatKurus: 4990, // [BURAYA YAZ]
  /** Bu tutarın üstü ücretsiz (kuruş). Örn. 500 TL → 50000 */
  freeAboveKurus: 50000, // [BURAYA YAZ]
  iban: '[BURAYA YAZ]',
  estimatedDelivery: '[BURAYA YAZ]',
} as const

export function calcShippingKurus(subtotalKurus: number): number {
  if (subtotalKurus <= 0) return 0
  if (subtotalKurus >= SHIPPING_CONFIG.freeAboveKurus) return 0
  return SHIPPING_CONFIG.flatKurus
}
