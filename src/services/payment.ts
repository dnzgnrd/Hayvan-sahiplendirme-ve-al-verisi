import { api } from '../api'
import type { Order, OrderCreateResponse } from '../types'

export interface PaymentProvider {
  readonly id: string
  readonly label: string
  readonly requiresExternalCheckout: boolean
}

export type OfflinePaymentMethod = 'cash_on_delivery' | 'bank_transfer'

export const OFFLINE_METHODS: {
  id: OfflinePaymentMethod
  label: string
  description: string
}[] = [
  {
    id: 'cash_on_delivery',
    label: 'Kapıda ödeme',
    description: 'sipariş eline ulaşınca nakit veya POS ile öde.',
  },
  {
    id: 'bank_transfer',
    label: 'Havale / EFT',
    description: 'sipariş sonrası IBAN’a transfer et.',
  },
]

export function getPaymentProviders(): PaymentProvider[] {
  return []
}

export interface PlaceOrderInput {
  items: { product_id: number; qty: number }[]
  bundles: { bundle_id: number; qty: number }[]
  coupon: string | null
  payment_method: OfflinePaymentMethod
  name: string
  phone: string
  city: string
  district: string
  address: string
  note: string
}

export async function placeOrder(
  input: PlaceOrderInput,
): Promise<OrderCreateResponse> {
  return api<OrderCreateResponse>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: input.items,
      bundles: input.bundles,
      coupon: input.coupon ?? '',
      payment_method: input.payment_method,
      name: input.name,
      phone: input.phone,
      city: input.city,
      district: input.district,
      address: input.address,
      note: input.note,
    }),
  })
}

export async function fetchMyOrders(): Promise<Order[]> {
  const data = await api<{ orders: Order[] }>('/api/orders')
  return data.orders
}

export async function fetchOrder(id: number): Promise<Order> {
  const data = await api<{ order: Order }>(`/api/orders/${id}`)
  return data.order
}
