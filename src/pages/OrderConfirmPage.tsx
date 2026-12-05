import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import LoadingState from '../components/LoadingState'
import { fetchOrder } from '../services/payment'
import type { Order } from '../types'
import { formatKurus } from '../utils/money'
import { OFFLINE_METHODS } from '../services/payment'

export default function OrderConfirmPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!Number.isFinite(orderId) || orderId < 1) {
      setError('Geçersiz sipariş.')
      setLoading(false)
      return
    }
    let active = true
    ;(async () => {
      try {
        const data = await fetchOrder(orderId)
        if (active) setOrder(data)
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError ? err.message : 'Sipariş alınamadı.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [orderId])

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Sipariş</h2>
      </div>

      {loading && <LoadingState label="sipariş yükleniyor…" />}
      {!loading && error && (
        <Card role="alert">
          <p className="font-semibold text-blush">{error}</p>
          <Link to="/siparislerim" className="mt-4 inline-block">
            <Button variant="sky">siparişlerim</Button>
          </Link>
        </Card>
      )}
      {!loading && order && (
        <Card className="space-y-4 text-center sm:text-left">
          <p className="font-display text-3xl">Siparişin alındı 🎉</p>
          <p className="text-lg font-semibold">
            sipariş no: <span className="font-display">#{order.id}</span>
          </p>
          <ul className="space-y-2 text-left text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span className="min-w-0 break-words">
                  {item.name} × {item.qty}
                  {item.bundle_id ? ' (paket)' : ''}
                </span>
                <span className="shrink-0 text-right">
                  {item.discount_kurus > 0 && (
                    <span className="mr-2 text-night/50 line-through">
                      {formatKurus(item.list_price_kurus * item.qty)}
                    </span>
                  )}
                  <span className="font-bold">
                    {formatKurus(item.unit_price_kurus * item.qty)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t-3 border-night pt-3 text-left text-sm">
            {order.discount_total_kurus > 0 && (
              <div className="flex justify-between text-blush">
                <span>toplam indirim</span>
                <span className="font-bold">
                  −{formatKurus(order.discount_total_kurus)}
                </span>
              </div>
            )}
            {order.coupon_code && (
              <p>
                kupon: <strong>{order.coupon_code}</strong>
              </p>
            )}
            <div className="flex justify-between">
              <span>kargo</span>
              <span className="font-bold">
                {order.shipping_kurus === 0
                  ? 'ücretsiz'
                  : formatKurus(order.shipping_kurus)}
              </span>
            </div>
            <div className="flex justify-between font-display text-xl">
              <span>toplam</span>
              <span>{formatKurus(order.total_kurus)}</span>
            </div>
            <p>
              ödeme:{' '}
              {OFFLINE_METHODS.find((m) => m.id === order.payment_method)
                ?.label ?? order.payment_method}
            </p>
            {order.payment_method === 'bank_transfer' && order.iban && (
              <p>
                IBAN: <strong>{order.iban}</strong>
              </p>
            )}
            <p className="pt-2 text-night/70">
              tahmini teslimat: {order.estimated_delivery ?? '[BURAYA YAZ]'}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link to="/magaza" className="min-w-0 flex-1">
              <Button variant="sunny" fullWidth>
                mağazaya dön
              </Button>
            </Link>
            <Link to="/siparislerim" className="min-w-0 flex-1">
              <Button variant="white" fullWidth>
                siparişlerim
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </section>
  )
}
