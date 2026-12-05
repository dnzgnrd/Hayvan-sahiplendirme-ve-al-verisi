import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import Countdown from '../components/Countdown'
import { useToast } from '../components/Toast'
import { useCart } from '../context/CartContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useScrollTopOnMount } from '../hooks/useListScrollRestore'
import type { Bundle, BundleDetailResponse } from '../types'
import { formatKurus } from '../utils/money'
import { parseIdParam } from '../utils/parseIdParam'
import { productPhotoUrl } from '../utils/petMedia'

export default function BundleDetailPage() {
  const { id: rawId } = useParams()
  const id = parseIdParam(rawId)
  const { addBundle } = useCart()
  const { showToast } = useToast()
  useScrollTopOnMount()

  const [bundle, setBundle] = useState<Bundle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (id === null) {
      setNotFound(true)
      setLoading(false)
      setBundle(null)
      return
    }
    setLoading(true)
    setError('')
    setNotFound(false)
    try {
      const data = await api<BundleDetailResponse>(`/api/bundles/${id}`)
      setBundle(data.bundle)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true)
        setBundle(null)
      } else {
        setError(err instanceof ApiError ? err.message : 'Paket yüklenemedi.')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const mainPhoto = bundle
    ? productPhotoUrl(bundle.photo) ??
      bundle.items.map((i) => productPhotoUrl(i.photo)).find(Boolean) ??
      null
    : null

  useDocumentMeta({
    title: bundle
      ? `${bundle.name} · Patili Dostlar`
      : notFound
        ? 'Paket yok · Patili Dostlar'
        : 'Paket · Patili Dostlar',
    description: bundle
      ? `${bundle.name}: ${bundle.description.slice(0, 140)}`
      : 'Patili Dostlar paket detayı.',
    image: mainPhoto,
  })

  const onAdd = () => {
    if (!bundle) return
    setBusy(true)
    try {
      addBundle(bundle, qty)
      showToast(`${bundle.name} sepete eklendi`, {
        actionLabel: 'Sepete git',
        actionTo: '/sepet',
      })
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <div className="grid gap-6 md:grid-cols-2" aria-busy="true">
          <div className="aspect-square animate-pulse rounded-3xl border-3 border-night bg-night/10" />
          <div className="space-y-3">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-night/10" />
            <div className="h-24 animate-pulse rounded-2xl bg-night/10" />
            <div className="h-12 animate-pulse rounded-2xl bg-night/10" />
          </div>
        </div>
        <p className="sr-only">paket yükleniyor…</p>
      </section>
    )
  }

  if (notFound || id === null) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <Card className="space-y-4">
          <h1 className="font-display text-3xl">Bu paket artık yok</h1>
          <p className="text-night/70">
            pasif, süresi dolmuş veya geçersiz bir adrese geldin.
          </p>
          <Link to="/magaza">
            <Button variant="sky">mağazaya dön</Button>
          </Link>
        </Card>
      </section>
    )
  }

  if (error || !bundle) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <Card role="alert" className="space-y-4">
          <p className="font-semibold text-blush">
            {error || 'Paket yüklenemedi.'}
          </p>
          <Button variant="sky" onClick={() => void load()}>
            tekrar dene
          </Button>
        </Card>
      </section>
    )
  }

  const collage = bundle.items
    .map((i) => productPhotoUrl(i.photo))
    .filter((x): x is string => Boolean(x))
    .slice(0, 4)

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10">
      <BackButton />

      <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
        <div className="overflow-hidden rounded-3xl border-3 border-night bg-lilac shadow-sticker">
          {productPhotoUrl(bundle.photo) ? (
            <img
              src={productPhotoUrl(bundle.photo) ?? undefined}
              alt=""
              className="aspect-square w-full object-cover"
            />
          ) : collage.length > 0 ? (
            <div
              className={[
                'grid aspect-square w-full',
                collage.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
              ].join(' ')}
            >
              {collage.map((src, idx) => (
                <img
                  key={`${src}-${idx}`}
                  src={src}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ))}
            </div>
          ) : (
            <div className="flex aspect-square items-center justify-center bg-sky/30 font-display text-2xl">
              paket
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <h1 className="font-display text-4xl break-words">{bundle.name}</h1>
          <p className="text-night/80 whitespace-pre-wrap">
            {bundle.description}
          </p>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-lg text-night/50 line-through">
              {formatKurus(bundle.list_total_kurus)}
            </span>
            <span className="font-display text-4xl">
              {formatKurus(bundle.price_kurus)}
            </span>
          </div>
          {bundle.savings_kurus > 0 && (
            <span className="inline-flex rounded-full border-3 border-night bg-blush px-3 py-1 text-sm font-bold text-white">
              {formatKurus(bundle.savings_kurus)} kazanç
              {bundle.sale_percent > 0 ? ` · %${bundle.sale_percent}` : ''}
            </span>
          )}
          <Countdown endsAt={bundle.ends_at} />

          <div className="hidden space-y-3 md:block">
            <label className="flex items-center gap-3 font-semibold">
              adet
              <select
                className="min-h-11 rounded-2xl border-3 border-night bg-white px-3"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="sky"
              fullWidth
              disabled={busy}
              onClick={onAdd}
            >
              paketi sepete ekle
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="mb-4 font-display text-2xl">Paketin içinde</h2>
        <ul className="space-y-3">
          {bundle.items.map((item) => {
            const src = productPhotoUrl(item.photo)
            return (
              <li
                key={item.product_id}
                className="flex gap-3 rounded-2xl border-3 border-night bg-white p-3"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-night bg-lilac">
                  {src ? (
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-lg">
                      ·
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold">{item.name}</p>
                  <p className="text-sm text-night/70">
                    {item.qty} adet · birim {formatKurus(item.list_price_kurus)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Mobil sabit CTA */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t-3 border-night bg-lilac/95 px-3 pt-2 shadow-[0_-3px_0_#2A1B3D] backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <label className="sr-only" htmlFor="bundle-qty-mobile">
            adet
          </label>
          <select
            id="bundle-qty-mobile"
            className="min-h-11 shrink-0 rounded-2xl border-3 border-night bg-white px-2"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <Button
            variant="sky"
            className="!min-h-11 flex-1"
            disabled={busy}
            onClick={onAdd}
          >
            paketi sepete ekle
          </Button>
        </div>
      </div>
    </section>
  )
}
