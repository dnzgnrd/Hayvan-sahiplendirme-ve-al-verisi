import { useEffect, useState } from 'react'

/** ends_at yoksa hiçbir şey render etmez. */
export default function Countdown({ endsAt }: { endsAt: string | null | undefined }) {
  const [label, setLabel] = useState('')

  useEffect(() => {
    if (!endsAt) {
      setLabel('')
      return
    }
    const tick = () => {
      const end = new Date(endsAt.replace(' ', 'T') + '+03:00').getTime()
      const diff = end - Date.now()
      if (Number.isNaN(end) || diff <= 0) {
        setLabel('kampanya bitti')
        return
      }
      const days = Math.floor(diff / 86_400_000)
      const hours = Math.floor((diff % 86_400_000) / 3_600_000)
      const mins = Math.floor((diff % 3_600_000) / 60_000)
      if (days > 0) {
        setLabel(`kampanyanın bitmesine ${days} gün ${hours} saat`)
      } else if (hours > 0) {
        setLabel(`kampanyanın bitmesine ${hours} saat ${mins} dk`)
      } else {
        setLabel(`kampanyanın bitmesine ${mins} dk`)
      }
    }
    tick()
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [endsAt])

  if (!endsAt || !label) return null

  return (
    <p className="text-xs font-semibold text-night/70" aria-live="polite">
      {label}
    </p>
  )
}
