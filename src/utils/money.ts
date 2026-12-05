const tryFormat = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
})

/** Kuruş (integer) → "₺349,90" */
export function formatKurus(kurus: number): string {
  return tryFormat.format(kurus / 100)
}

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1
  return Math.min(10, Math.max(1, Math.trunc(qty)))
}
