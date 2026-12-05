/** Türkçe göreli zaman: "az önce", "3 gün önce" */
export function formatRelativeTr(isoOrSql: string, now = Date.now()): string {
  const raw = isoOrSql.includes('T')
    ? isoOrSql
    : isoOrSql.replace(' ', 'T') + '+03:00'
  const then = new Date(raw).getTime()
  if (Number.isNaN(then)) return ''

  const diffSec = Math.max(0, Math.floor((now - then) / 1000))
  if (diffSec < 60) return 'az önce'
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `${mins} dakika önce`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} saat önce`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} gün önce`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} ay önce`
  const years = Math.floor(days / 365)
  return `${years} yıl önce`
}
