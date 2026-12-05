import { useState } from 'react'
import { Link } from 'react-router-dom'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import { useCart } from '../context/CartContext'
import { useCartQuote } from '../hooks/useCartQuote'
import { formatKurus } from '../utils/money'

function photoUrl(photo: string | null): string | null {
  if (!photo) return null
  return `/api/uploads/${photo.split('/').map(encodeURIComponent).join('/')}`
}

export default function CartPage() {
  const {
    products,
    bundles,
    coupon,
    setProductQuantity,
    setBundleQuantity,
    removeProduct,
    removeBundle,
    setCoupon,
  } = useCart()
  const { quote, loading, error } = useCartQuote()
  const [couponInput, setCouponInput] = useState(coupon ?? '')
  const [openBundle, setOpenBundle] = useState<number | null>(null)

  const empty = products.length === 0 && bundles.length === 0

  if (empty) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <BackButton />
        <div className="head mb-6">
          <h2>Sepet</h2>
        </div>
        <Card className="text-center">
          <p className="font-display text-2xl">Sepetin boş, hadi alışverişe!</p>
          <Link to="/magaza" className="mt-5 inline-block">
            <Button variant="sunny">mağazaya git</Button>
          </Link>
        </Card>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Sepet</h2>
      </div>

      <div className="space-y-4">
        {products.map((item) => {
          const line = quote?.lines.find(
            (l) => l.kind === 'product' && l.product_id === item.productId,
          )
          const src = photoUrl(item.photo)
          return (
            <Card key={`p-${item.productId}`} className="!overflow-hidden !p-0">
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-3 border-night bg-lilac">
                  {src ? (
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl" aria-hidden>
                      🛍️
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="break-words font-display text-xl">{item.name}</h3>
                  {line && (
                    <div className="flex flex-wrap items-baseline gap-2">
                      {line.discount_kurus > 0 && (
                        <span className="text-sm text-night/50 line-through">
                          {formatKurus(line.list_price_kurus)}
                        </span>
                      )}
                      <span className="font-bold">
                        {formatKurus(line.unit_price_kurus)}
                      </span>
                      {line.sale_percent > 0 && (
                        <span className="rounded-full border-2 border-night bg-blush px-2 py-0.5 text-xs font-bold text-white">
                          %{line.sale_percent} indirim
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <QtyControls
                  qty={item.quantity}
                  onDec={() => setProductQuantity(item.productId, item.quantity - 1)}
                  onInc={() => setProductQuantity(item.productId, item.quantity + 1)}
                  onRemove={() => removeProduct(item.productId)}
                />
              </div>
            </Card>
          )
        })}

        {bundles.map((item) => {
          const line = quote?.lines.find(
            (l) => l.kind === 'bundle' && l.bundle_id === item.bundleId,
          )
          const open = openBundle === item.bundleId
          return (
            <Card
              key={`b-${item.bundleId}`}
              className="!overflow-hidden !border-sky !p-0"
            >
              <div className="flex flex-col gap-3 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-sky">paket</p>
                    <h3 className="break-words font-display text-xl">{item.name}</h3>
                    {line && (
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm text-night/50 line-through">
                          {formatKurus(line.list_price_kurus)}
                        </span>
                        <span className="font-bold">
                          {formatKurus(line.unit_price_kurus)}
                        </span>
                      </div>
                    )}
                  </div>
                  <QtyControls
                    qty={item.quantity}
                    onDec={() => setBundleQuantity(item.bundleId, item.quantity - 1)}
                    onInc={() => setBundleQuantity(item.bundleId, item.quantity + 1)}
                    onRemove={() => removeBundle(item.bundleId)}
                  />
                </div>
                <Button
                  variant="white"
                  className="!min-h-11 self-start"
                  aria-expanded={open}
                  onClick={() =>
                    setOpenBundle(open ? null : item.bundleId)
                  }
                >
                  {open ? 'içeriği gizle' : 'paket içeriği'}
                </Button>
                {open && (
                  <ul className="space-y-2 rounded-2xl border-3 border-night/15 bg-lilac/50 p-3 text-sm">
                    {item.contents.map((c) => (
                      <li key={c.product_id} className="flex justify-between gap-2">
                        <span className="min-w-0 break-words">
                          {c.name} × {c.qty}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="mt-6 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="font-semibold">kupon kodu</span>
            <input
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3 text-base"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              autoComplete="off"
              placeholder="örn. PATILI10"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="sky"
              onClick={() => setCoupon(couponInput.trim() || null)}
            >
              uygula
            </Button>
            {coupon && (
              <Button variant="white" onClick={() => { setCoupon(null); setCouponInput('') }}>
                kuponu kaldır
              </Button>
            )}
          </div>
        </div>
        {quote?.coupon_error && (
          <p className="text-sm font-semibold text-blush" role="alert">
            {quote.coupon_error}
          </p>
        )}
        {quote?.coupon_code && (
          <p className="text-sm font-semibold text-mint">
            kupon uygulandı: {quote.coupon_code} (−
            {formatKurus(quote.coupon_discount_kurus)})
          </p>
        )}

        {loading && <p className="text-sm text-night/60">tutarlar hesaplanıyor…</p>}
        {error && (
          <p className="text-sm font-semibold text-blush" role="alert">
            {error}
          </p>
        )}

        {quote && (
          <div className="space-y-2 border-t-3 border-night pt-3">
            <div className="flex justify-between gap-3 text-sm">
              <span>ürün / paket ara toplam</span>
              <span className="font-bold">{formatKurus(quote.merchandise_kurus)}</span>
            </div>
            {quote.savings_kurus > 0 && (
              <div className="flex justify-between gap-3 text-sm text-blush">
                <span>toplam kazanç</span>
                <span className="font-bold">−{formatKurus(quote.savings_kurus)}</span>
              </div>
            )}
            <div className="flex justify-between gap-3 text-sm">
              <span>kargo</span>
              <span className="font-bold">
                {quote.shipping_kurus === 0
                  ? 'ücretsiz'
                  : formatKurus(quote.shipping_kurus)}
              </span>
            </div>
            <div className="flex justify-between gap-3 font-display text-xl">
              <span>genel toplam</span>
              <span>{formatKurus(quote.total_kurus)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap">
          <Link to="/odeme" className="min-w-0 flex-1">
            <Button variant="mint" fullWidth disabled={!quote || loading}>
              ödemeye geç
            </Button>
          </Link>
          <Link to="/magaza" className="min-w-0 flex-1">
            <Button variant="white" fullWidth>
              alışverişe devam
            </Button>
          </Link>
        </div>
      </Card>
    </section>
  )
}

function QtyControls({
  qty,
  onDec,
  onInc,
  onRemove,
}: {
  qty: number
  onDec: () => void
  onInc: () => void
  onRemove: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1 rounded-2xl border-3 border-night bg-white p-1">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl font-bold hover:bg-lilac"
          aria-label="adet azalt"
          disabled={qty <= 1}
          onClick={onDec}
        >
          −
        </button>
        <span className="min-w-8 text-center font-bold">{qty}</span>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl font-bold hover:bg-lilac"
          aria-label="adet artır"
          disabled={qty >= 10}
          onClick={onInc}
        >
          +
        </button>
      </div>
      <Button variant="white" className="!min-h-11" onClick={onRemove}>
        kaldır
      </Button>
    </div>
  )
}
