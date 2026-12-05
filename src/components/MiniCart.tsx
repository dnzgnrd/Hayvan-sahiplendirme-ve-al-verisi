import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useCartQuote } from '../hooks/useCartQuote'
import { formatKurus } from '../utils/money'
import Button from './Button'

function photoUrl(photo: string | null): string | null {
  if (!photo) return null
  return `/api/uploads/${photo.split('/').map(encodeURIComponent).join('/')}`
}

interface MiniCartProps {
  open: boolean
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export default function MiniCart({
  open,
  onClose,
  returnFocusRef,
}: MiniCartProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const {
    products,
    bundles,
    count,
    setProductQuantity,
    setBundleQuantity,
    removeProduct,
    removeBundle,
  } = useCart()
  const { quote } = useCartQuote()
  const empty = count === 0

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const panel = panelRef.current
    const focusables = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.hasAttribute('disabled'))
        : []

    window.setTimeout(() => {
      const list = focusables()
      list[0]?.focus()
    }, 10)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const list = focusables()
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      returnFocusRef.current?.focus()
    }
  }, [open, onClose, returnFocusRef])

  if (!open) return null

  const go = (path: string) => {
    onClose()
    navigate(path)
  }

  const onPanelKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'Escape') onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-[55]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-night/45"
        aria-label="Sepeti kapat"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Sepet"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
        className={[
          'absolute flex w-full flex-col overflow-hidden border-3 border-night bg-lilac shadow-sticker',
          'bottom-0 left-0 max-h-[92dvh] rounded-t-3xl pb-[env(safe-area-inset-bottom)]',
          'sm:bottom-auto sm:left-auto sm:right-0 sm:top-0 sm:h-full sm:max-h-none sm:w-[min(24rem,92vw)] sm:rounded-none sm:rounded-l-3xl sm:pb-0 sm:pt-[env(safe-area-inset-top)]',
        ].join(' ')}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-3 border-night bg-lilac px-4 py-3">
          <h2 id={titleId} className="font-display text-xl">
            Sepet {count > 0 ? `(${count})` : ''}
          </h2>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-3 border-night bg-white font-bold"
            aria-label="Kapat"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="max-h-[min(24rem,calc(92dvh-12rem))] overflow-y-auto overscroll-contain bg-lilac px-4 py-3 sm:max-h-none sm:min-h-0 sm:flex-1">
          {empty ? (
            <div className="space-y-4 py-6 text-center">
              <p className="font-display text-xl">
                Sepetin boş, hadi alışverişe!
              </p>
              <Button variant="sunny" onClick={() => go('/magaza')}>
                mağazaya git
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {products.map((item) => {
                const line = quote?.lines.find(
                  (l) =>
                    l.kind === 'product' && l.product_id === item.productId,
                )
                const src = photoUrl(item.photo)
                return (
                  <li
                    key={`p-${item.productId}`}
                    className="flex gap-3 rounded-2xl border-3 border-night bg-white p-3"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-night bg-lilac">
                      {src ? (
                        <img
                          src={src}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full items-center justify-center text-lg"
                          aria-hidden
                        >
                          ·
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="break-words text-sm font-bold">{item.name}</p>
                      <p className="text-sm font-semibold">
                        {line
                          ? formatKurus(line.unit_price_kurus)
                          : '…'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center rounded-xl border-2 border-night">
                          <button
                            type="button"
                            className="flex h-11 w-11 items-center justify-center font-bold"
                            aria-label="adet azalt"
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              setProductQuantity(
                                item.productId,
                                item.quantity - 1,
                              )
                            }
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-sm font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="flex h-11 w-11 items-center justify-center font-bold"
                            aria-label="adet artır"
                            disabled={item.quantity >= 10}
                            onClick={() =>
                              setProductQuantity(
                                item.productId,
                                item.quantity + 1,
                              )
                            }
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="min-h-11 text-sm font-bold underline"
                          onClick={() => removeProduct(item.productId)}
                        >
                          kaldır
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
              {bundles.map((item) => {
                const line = quote?.lines.find(
                  (l) => l.kind === 'bundle' && l.bundle_id === item.bundleId,
                )
                return (
                  <li
                    key={`b-${item.bundleId}`}
                    className="space-y-2 rounded-2xl border-3 border-sky bg-white p-3"
                  >
                    <p className="text-xs font-bold text-sky">paket</p>
                    <p className="break-words text-sm font-bold">{item.name}</p>
                    <p className="text-sm font-semibold">
                      {line ? formatKurus(line.unit_price_kurus) : '…'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-xl border-2 border-night">
                        <button
                          type="button"
                          className="flex h-11 w-11 items-center justify-center font-bold"
                          aria-label="adet azalt"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            setBundleQuantity(
                              item.bundleId,
                              item.quantity - 1,
                            )
                          }
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="flex h-11 w-11 items-center justify-center font-bold"
                          aria-label="adet artır"
                          disabled={item.quantity >= 10}
                          onClick={() =>
                            setBundleQuantity(
                              item.bundleId,
                              item.quantity + 1,
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="min-h-11 text-sm font-bold underline"
                        onClick={() => removeBundle(item.bundleId)}
                      >
                        kaldır
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {!empty && (
          <div className="shrink-0 space-y-3 border-t-3 border-night bg-lilac px-4 py-4">
            <div className="flex justify-between font-display text-lg">
              <span>ara toplam</span>
              <span>
                {quote
                  ? formatKurus(quote.merchandise_kurus)
                  : '…'}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="sky" fullWidth onClick={() => go('/sepet')}>
                sepete git
              </Button>
              <Button variant="mint" fullWidth onClick={() => go('/odeme')}>
                ödemeye geç
              </Button>
            </div>
            <Link
              to="/magaza"
              className="block text-center text-sm font-bold underline"
              onClick={onClose}
            >
              alışverişe devam
            </Link>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
