import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Bundle, Product } from '../types'
import { clampQty } from '../utils/money'

export interface CartProductItem {
  kind: 'product'
  productId: number
  name: string
  photo: string | null
  category: string
  quantity: number
}

export interface CartBundleItem {
  kind: 'bundle'
  bundleId: number
  name: string
  photo: string | null
  quantity: number
  contents: { product_id: number; name: string; qty: number; photo: string | null }[]
}

export type CartLine = CartProductItem | CartBundleItem

interface CartContextValue {
  products: CartProductItem[]
  bundles: CartBundleItem[]
  coupon: string | null
  count: number
  bounce: boolean
  addProduct: (product: Product) => void
  addBundle: (bundle: Bundle, qty?: number) => void
  setProductQuantity: (productId: number, quantity: number) => void
  setBundleQuantity: (bundleId: number, quantity: number) => void
  removeProduct: (productId: number) => void
  removeBundle: (bundleId: number) => void
  setCoupon: (code: string | null) => void
  clear: () => void
  quotePayload: {
    items: { product_id: number; qty: number }[]
    bundles: { bundle_id: number; qty: number }[]
    coupon: string | null
  }
}

const STORAGE_KEY = 'patili-cart-v3'
const CartContext = createContext<CartContextValue | null>(null)

interface StoredCart {
  products: CartProductItem[]
  bundles: CartBundleItem[]
  coupon: string | null
}

function readCart(): StoredCart {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { products: [], bundles: [], coupon: null }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return { products: [], bundles: [], coupon: null }
    }
    const row = parsed as Record<string, unknown>
    const products = Array.isArray(row.products)
      ? row.products.filter(isProduct)
      : []
    const bundles = Array.isArray(row.bundles)
      ? row.bundles.filter(isBundle)
      : []
    const coupon =
      typeof row.coupon === 'string' && row.coupon.trim() !== ''
        ? row.coupon.trim().toLocaleUpperCase('tr')
        : null
    return {
      products: products.map((p) => ({ ...p, quantity: clampQty(p.quantity) })),
      bundles: bundles.map((b) => ({ ...b, quantity: clampQty(b.quantity) })),
      coupon,
    }
  } catch {
    return { products: [], bundles: [], coupon: null }
  }
}

function isProduct(value: unknown): value is CartProductItem {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    r.kind === 'product' &&
    typeof r.productId === 'number' &&
    typeof r.name === 'string' &&
    typeof r.quantity === 'number'
  )
}

function isBundle(value: unknown): value is CartBundleItem {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    r.kind === 'bundle' &&
    typeof r.bundleId === 'number' &&
    typeof r.name === 'string' &&
    typeof r.quantity === 'number' &&
    Array.isArray(r.contents)
  )
}

function writeCart(data: StoredCart): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignore
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const initial = readCart()
  const [products, setProducts] = useState<CartProductItem[]>(initial.products)
  const [bundles, setBundles] = useState<CartBundleItem[]>(initial.bundles)
  const [coupon, setCouponState] = useState<string | null>(initial.coupon)
  const [bounce, setBounce] = useState(false)

  useEffect(() => {
    writeCart({ products, bundles, coupon })
  }, [products, bundles, coupon])

  const bump = useCallback(() => {
    setBounce(true)
    window.setTimeout(() => setBounce(false), 450)
  }, [])

  const addProduct = useCallback(
    (product: Product) => {
      setProducts((prev) => {
        const existing = prev.find((item) => item.productId === product.id)
        if (existing) {
          return prev.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: clampQty(item.quantity + 1) }
              : item,
          )
        }
        return [
          ...prev,
          {
            kind: 'product',
            productId: product.id,
            name: product.name,
            photo: product.photo,
            category: product.category,
            quantity: 1,
          },
        ]
      })
      bump()
    },
    [bump],
  )

  const addBundle = useCallback(
    (bundle: Bundle, qty = 1) => {
      const addBy = clampQty(qty)
      setBundles((prev) => {
        const existing = prev.find((item) => item.bundleId === bundle.id)
        if (existing) {
          return prev.map((item) =>
            item.bundleId === bundle.id
              ? { ...item, quantity: clampQty(item.quantity + addBy) }
              : item,
          )
        }
        return [
          ...prev,
          {
            kind: 'bundle',
            bundleId: bundle.id,
            name: bundle.name,
            photo: bundle.photo,
            quantity: addBy,
            contents: bundle.items.map((i) => ({
              product_id: i.product_id,
              name: i.name,
              qty: i.qty,
              photo: i.photo,
            })),
          },
        ]
      })
      bump()
    },
    [bump],
  )

  const setProductQuantity = useCallback((productId: number, quantity: number) => {
    const next = clampQty(quantity)
    setProducts((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: next } : item,
      ),
    )
  }, [])

  const setBundleQuantity = useCallback((bundleId: number, quantity: number) => {
    const next = clampQty(quantity)
    setBundles((prev) =>
      prev.map((item) =>
        item.bundleId === bundleId ? { ...item, quantity: next } : item,
      ),
    )
  }, [])

  const removeProduct = useCallback((productId: number) => {
    setProducts((prev) => prev.filter((item) => item.productId !== productId))
  }, [])

  const removeBundle = useCallback((bundleId: number) => {
    setBundles((prev) => prev.filter((item) => item.bundleId !== bundleId))
  }, [])

  const setCoupon = useCallback((code: string | null) => {
    setCouponState(
      code && code.trim() !== ''
        ? code.trim().toLocaleUpperCase('tr')
        : null,
    )
  }, [])

  const clear = useCallback(() => {
    setProducts([])
    setBundles([])
    setCouponState(null)
  }, [])

  const count = useMemo(
    () =>
      products.reduce((s, i) => s + i.quantity, 0) +
      bundles.reduce((s, i) => s + i.quantity, 0),
    [products, bundles],
  )

  const quotePayload = useMemo(
    () => ({
      items: products.map((p) => ({
        product_id: p.productId,
        qty: p.quantity,
      })),
      bundles: bundles.map((b) => ({
        bundle_id: b.bundleId,
        qty: b.quantity,
      })),
      coupon,
    }),
    [products, bundles, coupon],
  )

  const value = useMemo(
    () => ({
      products,
      bundles,
      coupon,
      count,
      bounce,
      addProduct,
      addBundle,
      setProductQuantity,
      setBundleQuantity,
      removeProduct,
      removeBundle,
      setCoupon,
      clear,
      quotePayload,
    }),
    [
      products,
      bundles,
      coupon,
      count,
      bounce,
      addProduct,
      addBundle,
      setProductQuantity,
      setBundleQuantity,
      removeProduct,
      removeBundle,
      setCoupon,
      clear,
      quotePayload,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart yalnızca CartProvider içinde kullanılabilir.')
  }
  return ctx
}
