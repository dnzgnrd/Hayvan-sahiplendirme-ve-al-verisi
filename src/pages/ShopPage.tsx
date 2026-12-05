import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import Countdown from '../components/Countdown'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import type {
  Bundle,
  BundlesResponse,
  Product,
  ProductsResponse,
} from '../types'
import { useListScrollRestore } from '../hooks/useListScrollRestore'
import { formatKurus } from '../utils/money'
import { productPhotoUrl } from '../utils/petMedia'

type Tab = 'all' | 'sale' | 'bundles'

export default function ShopPage() {
  useListScrollRestore('shop')
  const { user } = useAuth()
  const { addProduct, addBundle } = useCart()
  const { showToast } = useToast()
  const [tab, setTab] = useState<Tab>('all')
  const [products, setProducts] = useState<Product[]>([])
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [brokenIds, setBrokenIds] = useState<number[]>([])
  const [uploadingId, setUploadingId] = useState<number | null>(null)
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({})
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const [p, b] = await Promise.all([
          api<ProductsResponse>('/api/products'),
          api<BundlesResponse>('/api/bundles'),
        ])
        if (!active) return
        setProducts(p.products)
        setBundles(b.bundles)
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Mağaza yüklenemedi.')
        }
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const saleProducts = products.filter((p) => p.on_sale)
  const shownProducts =
    tab === 'sale' ? saleProducts : tab === 'all' ? products : []

  const uploadPhoto = async (productId: number, file: File) => {
    setUploadingId(productId)
    try {
      const form = new FormData()
      form.append('photo', file)
      const data = await api<{ product: Product }>(
        `/api/products/${productId}/photo`,
        { method: 'POST', body: form },
      )
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? data.product : p)),
      )
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Fotoğraf yüklenemedi.')
    } finally {
      setUploadingId(null)
      const input = fileRefs.current[productId]
      if (input) input.value = ''
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Mağaza</h2>
        <p className="mt-3 text-night/70">
          indirimler, paketler ve dost malzemeleri.
        </p>
      </div>

      <div
        className="mb-6 flex flex-wrap gap-2"
        role="tablist"
        aria-label="mağaza bölümleri"
      >
        {(
          [
            ['all', 'tüm ürünler'],
            ['sale', 'indirimdekiler'],
            ['bundles', 'paketler'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={[
              'min-h-11 rounded-2xl border-3 border-night px-4 py-2 font-display text-sm',
              tab === id ? 'bg-sunny' : 'bg-white',
            ].join(' ')}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {isAdmin && (
        <p className="mb-4 text-sm">
          <Link to="/yonetim" className="font-bold underline">
            yönetim paneli
          </Link>
        </p>
      )}

      {loading && <LoadingState label="mağaza yükleniyor…" />}
      {!loading && error && (
        <p className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-3" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && tab !== 'bundles' && (
        <>
          {shownProducts.length === 0 ? (
            <EmptyState
              message={
                tab === 'sale'
                  ? 'şu an indirimli ürün yok.'
                  : 'Henüz ürün yok.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shownProducts.map((product) => {
                const src = !brokenIds.includes(product.id)
                  ? productPhotoUrl(product.photo)
                  : null
                const unit = product.effective_price_kurus ?? product.price_kurus
                return (
                  <Card
                    key={product.id}
                    hover
                    className="group relative flex min-w-0 flex-col !overflow-hidden !p-0"
                  >
                    {product.on_sale && (product.sale_percent ?? 0) > 0 && (
                      <span className="absolute left-3 top-3 z-10 rounded-full border-3 border-night bg-blush px-2.5 py-1 text-xs font-bold text-white shadow-sticker-sm">
                        %{product.sale_percent} indirim
                      </span>
                    )}
                    <div
                      className="aspect-square w-full border-b-3 border-night bg-lilac"
                      style={src ? undefined : { background: '#FFE3C7' }}
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                          onError={() =>
                            setBrokenIds((prev) =>
                              prev.includes(product.id)
                                ? prev
                                : [...prev, product.id],
                            )
                          }
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-5xl" aria-hidden>
                          🛍️
                        </div>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                      <p className="text-sm font-semibold text-night/50">
                        {product.category}
                      </p>
                      <h3 className="break-words font-display text-xl">
                        {product.name}
                      </h3>
                      <div className="flex flex-wrap items-baseline gap-2">
                        {product.on_sale && (
                          <span className="text-sm text-night/50 line-through">
                            {formatKurus(product.price_kurus)}
                          </span>
                        )}
                        <span className="text-lg font-bold">
                          {formatKurus(unit)}
                        </span>
                      </div>
                      {product.on_sale && (product.savings_kurus ?? 0) > 0 && (
                        <p className="text-sm font-semibold text-blush">
                          {formatKurus(product.savings_kurus ?? 0)} kazanç
                        </p>
                      )}
                      <Countdown endsAt={product.sale_ends_at} />
                      <div className="mt-auto flex flex-col gap-2 pt-2">
                        <Button
                          variant="sunny"
                          className="w-full"
                          onClick={() => {
                            addProduct(product)
                            showToast(`${product.name} sepete eklendi`, {
                              actionLabel: 'Sepete git',
                              actionTo: '/sepet',
                            })
                          }}
                        >
                          sepete ekle
                        </Button>
                        {isAdmin && (
                          <>
                            <input
                              ref={(el) => {
                                fileRefs.current[product.id] = el
                              }}
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0]
                                if (f) void uploadPhoto(product.id, f)
                              }}
                            />
                            <Button
                              variant="sky"
                              disabled={uploadingId === product.id}
                              onClick={() =>
                                fileRefs.current[product.id]?.click()
                              }
                            >
                              {uploadingId === product.id
                                ? 'yükleniyor…'
                                : 'fotoğraf'}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}

      {!loading && !error && tab === 'bundles' && (
        <>
          {bundles.length === 0 ? (
            <EmptyState message="şu an aktif paket yok." />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {bundles.map((bundle) => (
                <BundleCard
                  key={bundle.id}
                  bundle={bundle}
                  onAdd={() => {
                    addBundle(bundle)
                    showToast(`${bundle.name} sepete eklendi`, {
                      actionLabel: 'Sepete git',
                      actionTo: '/sepet',
                    })
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

    </section>
  )
}

function BundleCard({
  bundle,
  onAdd,
}: {
  bundle: Bundle
  onAdd: () => void
}) {
  return (
    <Card hover className="relative !border-sky min-w-0 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-display text-2xl">
          <Link
            to={`/paketler/${bundle.id}`}
            className="stretched-link"
            aria-label={`${bundle.name} paketini aç`}
          >
            {bundle.name}
          </Link>
        </h3>
        {bundle.sale_percent > 0 && (
          <span className="relative z-10 rounded-full border-3 border-night bg-sunny px-3 py-1 text-xs font-bold">
            %{bundle.sale_percent} paket indirimi
          </span>
        )}
      </div>
      <p className="text-sm text-night/70">{bundle.description}</p>
      <ul className="flex flex-wrap gap-2">
        {bundle.items.map((item) => {
          const src = productPhotoUrl(item.photo)
          return (
            <li
              key={item.product_id}
              className="flex max-w-full items-center gap-2 rounded-2xl border-3 border-night/20 bg-lilac/60 px-2 py-1 text-xs"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-night/20 bg-white">
                {src ? (
                  <img src={src} alt="" className="h-full w-full object-cover" />
                ) : (
                  '·'
                )}
              </span>
              <span className="min-w-0 break-words">
                {item.name} × {item.qty}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-sm text-night/50 line-through">
          {formatKurus(bundle.list_total_kurus)}
        </span>
        <span className="font-display text-2xl">
          {formatKurus(bundle.price_kurus)}
        </span>
      </div>
      {bundle.savings_kurus > 0 && (
        <p className="text-sm font-semibold text-blush">
          {formatKurus(bundle.savings_kurus)} kazanç
        </p>
      )}
      <Countdown endsAt={bundle.ends_at} />
      <div className="relative z-10">
        <Button variant="sky" fullWidth onClick={onAdd}>
          paketi sepete ekle
        </Button>
      </div>
    </Card>
  )
}
