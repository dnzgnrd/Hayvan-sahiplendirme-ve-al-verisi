import { useEffect } from 'react'

/** Liste sayfasında kaydırma konumunu saklar / geri yükler. */
export function useListScrollRestore(key: string): void {
  useEffect(() => {
    const stored = sessionStorage.getItem(`scroll:${key}`)
    if (stored) {
      const y = Number(stored)
      if (!Number.isNaN(y)) {
        requestAnimationFrame(() => window.scrollTo(0, y))
      }
    }
    return () => {
      sessionStorage.setItem(`scroll:${key}`, String(window.scrollY))
    }
  }, [key])
}

/** Detay sayfasında en üste kaydır. */
export function useScrollTopOnMount(): void {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
}
