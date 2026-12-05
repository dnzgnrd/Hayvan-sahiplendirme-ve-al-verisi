import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type HTMLAttributes,
} from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import AuthModal from '../components/AuthModal'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import { SHIPPING_CONFIG } from '../config/shipping'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useCartQuote } from '../hooks/useCartQuote'
import {
  OFFLINE_METHODS,
  placeOrder,
  type OfflinePaymentMethod,
} from '../services/payment'
import { formatKurus } from '../utils/money'

type Step = 1 | 2 | 3

interface DeliveryForm {
  name: string
  phone: string
  city: string
  district: string
  address: string
  note: string
}

const emptyForm: DeliveryForm = {
  name: '',
  phone: '',
  city: '',
  district: '',
  address: '',
  note: '',
}

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth()
  const { products, bundles, quotePayload, clear } = useCart()
  const { quote } = useCartQuote()
  const navigate = useNavigate()
  const [authOpen, setAuthOpen] = useState(false)
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<DeliveryForm>(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof DeliveryForm, string>>>({})
  const [method, setMethod] = useState<OfflinePaymentMethod>('cash_on_delivery')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && !user) {
      setAuthOpen(true)
    }
  }, [authLoading, user])

  useEffect(() => {
    if (user?.name && !form.name) {
      setForm((prev) => ({ ...prev, name: user.name }))
    }
  }, [user, form.name])

  const steps = useMemo(
    () => [
      { n: 1 as const, label: 'teslimat' },
      { n: 2 as const, label: 'ödeme' },
      { n: 3 as const, label: 'onay' },
    ],
    [],
  )

  if (!authLoading && products.length === 0 && bundles.length === 0) {
    return <Navigate to="/sepet" replace />
  }

  const validateDelivery = (): boolean => {
    const next: Partial<Record<keyof DeliveryForm, string>> = {}
    if (form.name.trim().length < 2) next.name = 'ad soyad en az 2 karakter olmalı.'
    if (!/^[0-9+\s()-]{10,30}$/.test(form.phone.trim())) {
      next.phone = 'geçerli bir telefon gir (en az 10 karakter).'
    }
    if (form.city.trim().length < 2) next.city = 'il zorunlu.'
    if (form.district.trim().length < 2) next.district = 'ilçe zorunlu.'
    if (form.address.trim().length < 10) {
      next.address = 'açık adres en az 10 karakter olmalı.'
    }
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const goNextFromDelivery = (e: FormEvent) => {
    e.preventDefault()
    if (!user) {
      setAuthOpen(true)
      return
    }
    if (validateDelivery()) setStep(2)
  }

  const submitOrder = async () => {
    if (!user) {
      setAuthOpen(true)
      return
    }
    setBusy(true)
    setError('')
    try {
      const data = await placeOrder({
        items: quotePayload.items,
        bundles: quotePayload.bundles,
        coupon: quotePayload.coupon,
        payment_method: method,
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        address: form.address.trim(),
        note: form.note.trim(),
      })
      clear()
      navigate(`/siparis/${data.order.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sipariş oluşturulamadı.')
    } finally {
      setBusy(false)
    }
  }

  const summary = (
    <Card className="space-y-3">
      <h3 className="font-display text-xl">sipariş özeti</h3>
      <ul className="space-y-2 text-sm">
        {(quote?.lines ?? []).map((line, idx) => (
          <li
            key={`${line.kind}-${line.product_id ?? line.bundle_id}-${idx}`}
            className="flex justify-between gap-2"
          >
            <span className="min-w-0 break-words">
              {line.name} × {line.qty}
              {line.kind === 'bundle' ? ' (paket)' : ''}
            </span>
            <span className="shrink-0 font-semibold">
              {formatKurus(line.line_total_kurus)}
            </span>
          </li>
        ))}
      </ul>
      <div className="space-y-1 border-t border-night/20 pt-2 text-sm">
        {quote && quote.savings_kurus > 0 && (
          <div className="flex justify-between text-blush">
            <span>kazanç</span>
            <span className="font-bold">−{formatKurus(quote.savings_kurus)}</span>
          </div>
        )}
        {quote?.coupon_code && (
          <div className="flex justify-between">
            <span>kupon ({quote.coupon_code})</span>
            <span className="font-bold">
              −{formatKurus(quote.coupon_discount_kurus)}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span>ara toplam</span>
          <span className="font-bold">
            {formatKurus(quote?.merchandise_kurus ?? 0)}
          </span>
        </div>
        <div className="flex justify-between">
          <span>kargo</span>
          <span className="font-bold">
            {!quote || quote.shipping_kurus === 0
              ? 'ücretsiz'
              : formatKurus(quote.shipping_kurus)}
          </span>
        </div>
        <div className="flex justify-between font-display text-lg">
          <span>toplam</span>
          <span>{formatKurus(quote?.total_kurus ?? 0)}</span>
        </div>
      </div>
    </Card>
  )

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Ödeme</h2>
      </div>

      <ol className="mb-8 flex flex-wrap gap-2" aria-label="ödeme adımları">
        {steps.map((s) => (
          <li
            key={s.n}
            className={[
              'min-h-11 rounded-2xl border-3 border-night px-3 py-2 text-sm font-bold',
              step === s.n ? 'bg-sunny' : step > s.n ? 'bg-mint/40' : 'bg-white',
            ].join(' ')}
          >
            {s.n}) {s.label}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          {step > 1 && (
            <Button
              variant="white"
              className="!min-h-11"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as Step) : s))}
            >
              ← önceki adım
            </Button>
          )}

          {step === 1 && (
            <Card>
              <form className="space-y-3" onSubmit={goNextFromDelivery}>
                <Field
                  label="ad soyad"
                  value={form.name}
                  error={fieldErrors.name}
                  autoComplete="name"
                  onChange={(v) => setForm((f) => ({ ...f, name: v }))}
                />
                <Field
                  label="telefon"
                  value={form.phone}
                  error={fieldErrors.phone}
                  autoComplete="tel"
                  inputMode="tel"
                  type="tel"
                  onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="il"
                    value={form.city}
                    error={fieldErrors.city}
                    autoComplete="address-level1"
                    onChange={(v) => setForm((f) => ({ ...f, city: v }))}
                  />
                  <Field
                    label="ilçe"
                    value={form.district}
                    error={fieldErrors.district}
                    autoComplete="address-level2"
                    onChange={(v) => setForm((f) => ({ ...f, district: v }))}
                  />
                </div>
                <Field
                  label="açık adres"
                  value={form.address}
                  error={fieldErrors.address}
                  autoComplete="street-address"
                  multiline
                  onChange={(v) => setForm((f) => ({ ...f, address: v }))}
                />
                <Field
                  label="not (isteğe bağlı)"
                  value={form.note}
                  onChange={(v) => setForm((f) => ({ ...f, note: v }))}
                  multiline
                />
                <Button type="submit" variant="mint" fullWidth>
                  devam et
                </Button>
              </form>
            </Card>
          )}

          {step === 2 && (
            <Card className="space-y-4">
              <fieldset className="space-y-3">
                <legend className="font-display text-xl">ödeme yöntemi</legend>
                {OFFLINE_METHODS.map((m) => (
                  <label
                    key={m.id}
                    className={[
                      'flex min-h-11 cursor-pointer gap-3 rounded-2xl border-3 border-night p-3',
                      method === m.id ? 'bg-mint/30' : 'bg-white',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="payment"
                      className="mt-1"
                      checked={method === m.id}
                      onChange={() => setMethod(m.id)}
                    />
                    <span>
                      <span className="block font-bold">{m.label}</span>
                      <span className="text-sm text-night/70">{m.description}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {method === 'bank_transfer' && (
                <p className="rounded-2xl border-3 border-night bg-lilac px-3 py-2 text-sm">
                  IBAN: <strong>{SHIPPING_CONFIG.iban}</strong>
                </p>
              )}
              <p className="text-xs text-night/60">
                kart bilgisi bu sitede toplanmaz. kartlı ödeme ileride iyzico /
                PayTR ile eklenecek.
              </p>
              <Button variant="mint" fullWidth onClick={() => setStep(3)}>
                özete geç
              </Button>
            </Card>
          )}

          {step === 3 && (
            <Card className="space-y-4">
              <h3 className="font-display text-xl">özet ve onay</h3>
              <div className="text-sm leading-relaxed">
                <p>
                  <strong>{form.name}</strong> · {form.phone}
                </p>
                <p>
                  {form.district} / {form.city}
                </p>
                <p className="break-words">{form.address}</p>
                {form.note && <p className="mt-2 text-night/70">not: {form.note}</p>}
                <p className="mt-2 font-semibold">
                  ödeme:{' '}
                  {OFFLINE_METHODS.find((m) => m.id === method)?.label}
                </p>
              </div>
              {error && (
                <p className="font-semibold text-blush" role="alert">
                  {error}
                </p>
              )}
              <Button
                variant="sunny"
                fullWidth
                disabled={busy || !user}
                onClick={() => void submitOrder()}
              >
                {busy ? 'gönderiliyor…' : 'siparişi onayla'}
              </Button>
              {!user && (
                <p className="text-sm">
                  onay için{' '}
                  <button
                    type="button"
                    className="font-bold underline"
                    onClick={() => setAuthOpen(true)}
                  >
                    giriş yap
                  </button>
                </p>
              )}
            </Card>
          )}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          {summary}
          <Link
            to="/sepet"
            className="mt-3 inline-block text-sm font-bold underline"
          >
            sepete dön
          </Link>
        </aside>
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        title="ödemeye devam etmek için giriş yap"
      />
    </section>
  )
}

function Field({
  label,
  value,
  onChange,
  error,
  autoComplete,
  inputMode,
  type = 'text',
  multiline = false,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  autoComplete?: string
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode']
  type?: string
  multiline?: boolean
}) {
  const cls =
    'w-full rounded-2xl border-3 border-night bg-white px-4 py-3 text-base'
  return (
    <label className="block space-y-1">
      <span className="font-semibold">{label}</span>
      {multiline ? (
        <textarea
          className={`${cls} min-h-[6rem] resize-y`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
        />
      ) : (
        <input
          className={cls}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          type={type}
        />
      )}
      {error && (
        <span className="block text-sm font-semibold text-blush" role="alert">
          {error}
        </span>
      )}
    </label>
  )
}
