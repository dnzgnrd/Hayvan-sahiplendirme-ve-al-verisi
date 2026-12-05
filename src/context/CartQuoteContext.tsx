import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiError } from '../api'
import { useCart } from './CartContext'
import type { CartQuote } from '../types'

interface CartQuoteValue {
  quote: CartQuote | null
  loading: boolean
  error: string
  refresh: () => void
}

const CartQuoteContext = createContext<CartQuoteValue | null>(null)

/** Tek quote isteği — header, mini sepet ve alt çubuk aynı özeti paylaşır. */
export function CartQuoteProvider({ children }: { children: ReactNode }) {
  const { quotePayload, products, bundles } = useCart()
  const [quote, setQuote] = useState<CartQuote | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  const empty = products.length === 0 && bundles.length === 0
  const requestBody = useMemo(
    () =>
      JSON.stringify({
        items: quotePayload.items,
        bundles: quotePayload.bundles,
        coupon: quotePayload.coupon ?? '',
      }),
    [quotePayload],
  )

  useEffect(() => {
    if (empty) {
      setQuote(null)
      setError('')
      setLoading(false)
      return
    }

    let active = true
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true)
        setError('')
        try {
          const data = await api<CartQuote>('/api/cart/quote', {
            method: 'POST',
            body: requestBody,
          })
          if (active) setQuote(data)
        } catch (err) {
          if (active) {
            setQuote(null)
            setError(
              err instanceof ApiError ? err.message : 'Sepet özeti alınamadı.',
            )
          }
        } finally {
          if (active) setLoading(false)
        }
      })()
    }, 200)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [requestBody, empty, tick])

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  const value = useMemo(
    () => ({ quote, loading, error, refresh }),
    [quote, loading, error, refresh],
  )

  return (
    <CartQuoteContext.Provider value={value}>
      {children}
    </CartQuoteContext.Provider>
  )
}

export function useCartQuote(): CartQuoteValue {
  const ctx = useContext(CartQuoteContext)
  if (!ctx) {
    throw new Error(
      'useCartQuote yalnızca CartQuoteProvider içinde kullanılabilir.',
    )
  }
  return ctx
}
