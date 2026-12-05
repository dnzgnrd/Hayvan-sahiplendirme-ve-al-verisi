import { useEffect, useState } from 'react'

/** Her dakika güncellenen Date — klinik durumu için. */
export function useTickingNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])

  return now
}
