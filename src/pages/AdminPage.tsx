import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import LoadingState from '../components/LoadingState'
import { useAuth } from '../context/AuthContext'
import type { Bundle, Product, ProductsResponse } from '../types'
import { formatKurus } from '../utils/money'

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [coupons, setCoupons] = useState<
    {
      id: number
      code: string
      type: string
      value: number
      active: boolean
      used_count: number
      max_uses: number | null
    }[]
  >([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    setLoading(true)
    setErr('')
    try {
      const [p, b, c] = await Promise.all([
        api<ProductsResponse>('/api/products'),
        api<{ bundles: Bundle[] }>('/api/admin/bundles'),
        api<{ coupons: typeof coupons }>('/api/admin/coupons'),
      ])
      setProducts(p.products)
      setBundles(b.bundles)
      setCoupons(c.coupons)
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Yönetim verisi alınamadı.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') void load()
  }, [user])

  if (authLoading) return <LoadingState label="oturum kontrol…" />
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  const setSale = async (product: Product, e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setMsg('')
    setErr('')
    try {
      await api(`/api/admin/products/${product.id}/sale`, {
        method: 'PATCH',
        body: JSON.stringify({
          sale_price_kurus: Number(fd.get('sale_price_kurus')),
          sale_starts_at: String(fd.get('sale_starts_at') || ''),
          sale_ends_at: String(fd.get('sale_ends_at') || ''),
        }),
      })
      setMsg(`${product.name} indirimi kaydedildi.`)
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Kayıt başarısız.')
    }
  }

  const clearSale = async (productId: number) => {
    setMsg('')
    try {
      await api(`/api/admin/products/${productId}/sale`, {
        method: 'PATCH',
        body: JSON.stringify({ clear: true }),
      })
      setMsg('İndirim kaldırıldı.')
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Kaldırılamadı.')
    }
  }

  const createBundle = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const ids = String(fd.get('product_ids') || '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => n > 0)
    setMsg('')
    setErr('')
    try {
      await api('/api/admin/bundles', {
        method: 'POST',
        body: JSON.stringify({
          name: String(fd.get('name') || ''),
          description: String(fd.get('description') || ''),
          price_kurus: Number(fd.get('price_kurus')),
          starts_at: String(fd.get('starts_at') || ''),
          ends_at: String(fd.get('ends_at') || ''),
          items: ids.map((product_id) => ({ product_id, qty: 1 })),
        }),
      })
      setMsg('Paket oluşturuldu.')
      e.currentTarget.reset()
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Paket kaydedilemedi.')
    }
  }

  const toggleBundle = async (id: number, active: boolean) => {
    try {
      await api(`/api/admin/bundles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !active }),
      })
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Güncellenemedi.')
    }
  }

  const createCoupon = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setMsg('')
    setErr('')
    try {
      await api('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: String(fd.get('code') || ''),
          type: String(fd.get('type') || 'percent'),
          value: Number(fd.get('value')),
          min_cart_kurus: Number(fd.get('min_cart_kurus') || 0),
          max_uses: fd.get('max_uses') ? Number(fd.get('max_uses')) : null,
          expires_at: String(fd.get('expires_at') || ''),
        }),
      })
      setMsg('Kupon oluşturuldu.')
      e.currentTarget.reset()
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Kupon kaydedilemedi.')
    }
  }

  const toggleCoupon = async (id: number, active: boolean) => {
    try {
      await api(`/api/admin/coupons/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !active }),
      })
      await load()
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Güncellenemedi.')
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Yönetim</h2>
      </div>
      {msg && <p className="mb-3 font-semibold text-mint">{msg}</p>}
      {err && (
        <p className="mb-3 font-semibold text-blush" role="alert">
          {err}
        </p>
      )}
      {loading && <LoadingState label="yükleniyor…" />}

      <div className="space-y-8">
        <Card className="space-y-4">
          <h3 className="font-display text-xl">ürün indirimleri</h3>
          {products.map((p) => (
            <form
              key={p.id}
              className="space-y-2 border-b border-night/10 pb-4"
              onSubmit={(e) => void setSale(p, e)}
            >
              <p className="font-semibold">
                {p.name} · liste {formatKurus(p.price_kurus)}
                {p.on_sale ? ` · aktif ${formatKurus(p.effective_price_kurus ?? 0)}` : ''}
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  name="sale_price_kurus"
                  type="number"
                  className="rounded-2xl border-3 border-night px-3 py-2 text-base"
                  placeholder="indirimli kuruş"
                  defaultValue={p.raw_sale_price_kurus ?? ''}
                  required
                />
                <input
                  name="sale_starts_at"
                  className="rounded-2xl border-3 border-night px-3 py-2 text-base"
                  placeholder="başlangıç YYYY-MM-DD HH:MM:SS"
                  defaultValue={p.sale_starts_at ?? ''}
                />
                <input
                  name="sale_ends_at"
                  className="rounded-2xl border-3 border-night px-3 py-2 text-base"
                  placeholder="bitiş"
                  defaultValue={p.sale_ends_at ?? ''}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="sunny">
                  indirim kaydet
                </Button>
                <Button
                  type="button"
                  variant="white"
                  onClick={() => void clearSale(p.id)}
                >
                  kaldır
                </Button>
              </div>
            </form>
          ))}
        </Card>

        <Card className="space-y-4">
          <h3 className="font-display text-xl">paketler</h3>
          <ul className="space-y-2 text-sm">
            {bundles.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {b.name} · {formatKurus(b.price_kurus)} ·{' '}
                  {b.active ? 'aktif' : 'pasif'}
                </span>
                <Button
                  variant="white"
                  className="!min-h-11"
                  onClick={() => void toggleBundle(b.id, !!b.active)}
                >
                  {b.active ? 'pasife al' : 'aktifle'}
                </Button>
              </li>
            ))}
          </ul>
          <form className="space-y-2" onSubmit={(e) => void createBundle(e)}>
            <input
              name="name"
              required
              placeholder="paket adı"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <textarea
              name="description"
              placeholder="açıklama"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="price_kurus"
              type="number"
              required
              placeholder="paket fiyatı (kuruş)"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="product_ids"
              required
              placeholder="ürün id'leri virgülle: 1,2,5"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="starts_at"
              placeholder="başlangıç (opsiyonel)"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="ends_at"
              placeholder="bitiş (opsiyonel)"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <Button type="submit" variant="sky">
              paket oluştur
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <h3 className="font-display text-xl">kuponlar</h3>
          <ul className="space-y-2 text-sm">
            {coupons.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {c.code} · {c.type} {c.value} · kullanım {c.used_count}
                  {c.max_uses !== null ? `/${c.max_uses}` : ''} ·{' '}
                  {c.active ? 'aktif' : 'pasif'}
                </span>
                <Button
                  variant="white"
                  onClick={() => void toggleCoupon(c.id, c.active)}
                >
                  {c.active ? 'pasife al' : 'aktifle'}
                </Button>
              </li>
            ))}
          </ul>
          <form className="space-y-2" onSubmit={(e) => void createCoupon(e)}>
            <input
              name="code"
              required
              placeholder="kod"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <select
              name="type"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            >
              <option value="percent">percent</option>
              <option value="fixed">fixed</option>
            </select>
            <input
              name="value"
              type="number"
              required
              placeholder="değer"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="min_cart_kurus"
              type="number"
              placeholder="min sepet kuruş"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="max_uses"
              type="number"
              placeholder="max kullanım"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <input
              name="expires_at"
              placeholder="bitiş tarihi"
              className="w-full rounded-2xl border-3 border-night px-3 py-2 text-base"
            />
            <Button type="submit" variant="mint">
              kupon oluştur
            </Button>
          </form>
        </Card>
      </div>
    </section>
  )
}
