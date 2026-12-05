import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useCartQuote } from '../hooks/useCartQuote'
import { formatKurus } from '../utils/money'
import Button from './Button'

/** Mağaza / ürün listeleyen sayfalar (mobil alt çubuk). */
function isProductListingPath(pathname: string): boolean {
  return pathname === '/magaza' || pathname.startsWith('/magaza/')
}

/** 768px altında, listeleyen sayfalarda sabit sepet çubuğu. */
export default function MobileCartBar() {
  const { count } = useCart()
  const { quote } = useCartQuote()
  const { pathname } = useLocation()

  if (count === 0 || !isProductListingPath(pathname)) return null

  const totalLabel = quote ? formatKurus(quote.total_kurus) : '…'

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[45] border-t-3 border-night bg-lilac/95 px-3 pt-2 shadow-[0_-3px_0_#2A1B3D] backdrop-blur md:hidden"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-sm font-bold">
          {count} ürün · {totalLabel}
        </p>
        <Link to="/sepet" className="shrink-0">
          <Button variant="mint" className="!min-h-11 !px-4">
            sepete git
          </Button>
        </Link>
      </div>
    </div>
  )
}

/** Alt çubuk varken sayfa altına boşluk bırakır. */
export function useMobileCartBarPadding(): string {
  const { count } = useCart()
  const { pathname } = useLocation()
  if (count === 0 || !isProductListingPath(pathname)) return ''
  return 'pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0'
}
