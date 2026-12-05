import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api'
import AuthModal from '../components/AuthModal'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import { useAuth } from '../context/AuthContext'
import { fetchMyOrders, OFFLINE_METHODS } from '../services/payment'
import type { Order } from '../types'
import { formatKurus } from '../utils/money'

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authOpen, setAuthOpen] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchMyOrders()
      setOrders(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Siparişler alınamadı.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setAuthOpen(true)
      setLoading(false)
      return
    }
    void load()
  }, [user, authLoading])

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Siparişlerim</h2>
      </div>

      {!user && !authLoading && (
        <Card>
          <p>siparişlerini görmek için giriş yapmalısın.</p>
          <Button
            variant="mint"
            className="mt-3"
            onClick={() => setAuthOpen(true)}
          >
            giriş yap
          </Button>
        </Card>
      )}

      {user && loading && <LoadingState label="siparişler yükleniyor…" />}
      {user && !loading && error && (
        <Card role="alert">
          <p className="font-semibold text-blush">{error}</p>
          <Button variant="night" className="mt-3" onClick={() => void load()}>
            tekrar dene
          </Button>
        </Card>
      )}
      {user && !loading && !error && orders.length === 0 && (
        <EmptyState message="Henüz siparişin yok. İlk siparişi sen ver!" />
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl">sipariş #{order.id}</h3>
              <span className="rounded-full border-3 border-night bg-lilac px-3 py-1 text-xs font-bold">
                {order.status}
              </span>
            </div>
            <p className="text-sm text-night/70">{order.created_at}</p>
            <p className="font-bold">{formatKurus(order.total_kurus)}</p>
            <p className="text-sm">
              {OFFLINE_METHODS.find((m) => m.id === order.payment_method)
                ?.label ?? order.payment_method}
            </p>
            <Link to={`/siparis/${order.id}`}>
              <Button variant="sky" className="!min-h-11">
                detay
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => void load()}
        title="siparişler için giriş yap"
      />
    </section>
  )
}
