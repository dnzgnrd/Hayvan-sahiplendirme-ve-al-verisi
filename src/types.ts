export type Role = 'user' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  created_at: string
}

export interface Pet {
  id: number
  name: string
  type: string
  age: number
  about: string
  status: 'available' | 'adopted' | 'pending'
  photo: string | null
  created_by?: number | null
  created_at: string
  applied?: boolean
  mine?: boolean
  /** Detay API: yalnızca görünen ilk ad */
  owner_display_name?: string
}

export interface PetDetailResponse {
  pet: Pet
  similar: Pet[]
}

export interface AdoptionRequest {
  id: number
  pet_id: number
  user_id: number
  phone: string
  note: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export interface Answer {
  id: number
  question_id: number
  user_id: number
  user_name: string
  body: string
  created_at: string
  like_count: number
  liked_by_me: boolean
}

export interface Question {
  id: number
  user_id: number
  user_name: string
  title: string
  body: string
  created_at: string
  answers: Answer[]
}

export interface Clinic {
  id: number
  name: string
  lat: number
  lng: number
  phone: string
  address: string
  /** Gün anahtarları: pazartesi…pazar veya legacy (hafta_ici, her_gun…) */
  open_hours: Record<string, string> | string[]
  is_24h: boolean
  distance_km?: number | null
}

export interface Product {
  id: number
  name: string
  /** Liste fiyatı, kuruş (tam sayı) */
  price_kurus: number
  sale_price_kurus?: number | null
  sale_percent?: number
  sale_ends_at?: string | null
  sale_starts_at?: string | null
  on_sale?: boolean
  effective_price_kurus?: number
  savings_kurus?: number
  raw_sale_price_kurus?: number | null
  category: string
  photo: string | null
}

export interface BundleItemRef {
  product_id: number
  name: string
  qty: number
  photo: string | null
  list_price_kurus: number
}

export interface Bundle {
  id: number
  name: string
  description: string
  photo: string | null
  price_kurus: number
  list_total_kurus: number
  savings_kurus: number
  sale_percent: number
  starts_at: string | null
  ends_at: string | null
  items: BundleItemRef[]
  active?: boolean
}

export interface BundleDetailResponse {
  bundle: Bundle
}

export interface QuoteLine {
  kind: 'product' | 'bundle'
  product_id: number | null
  bundle_id: number | null
  name: string
  photo: string | null
  qty: number
  list_price_kurus: number
  unit_price_kurus: number
  discount_kurus: number
  line_discount_kurus: number
  line_total_kurus: number
  sale_percent: number
  on_sale: boolean
  contents: BundleItemRef[] | null
  ends_at?: string | null
}

export interface CartQuote {
  lines: QuoteLine[]
  merchandise_kurus: number
  list_total_kurus: number
  line_discount_kurus: number
  coupon_code: string | null
  coupon_discount_kurus: number
  discount_total_kurus: number
  shipping_kurus: number
  total_kurus: number
  savings_kurus: number
  coupon_error: string | null
}

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'shipped'
  | 'completed'
  | 'cancelled'

export type PaymentMethod = 'cash_on_delivery' | 'bank_transfer'

export interface OrderItem {
  id: number
  order_id: number
  product_id: number | null
  bundle_id: number | null
  name: string
  unit_price_kurus: number
  list_price_kurus: number
  discount_kurus: number
  qty: number
}

export interface Order {
  id: number
  user_id: number
  status: OrderStatus
  payment_method: PaymentMethod
  total_kurus: number
  shipping_kurus: number
  discount_total_kurus: number
  coupon_code: string | null
  name: string
  phone: string
  city: string
  district: string
  address: string
  note: string
  created_at: string
  items: OrderItem[]
  estimated_delivery?: string
  iban?: string
}

export interface BundlesResponse {
  bundles: Bundle[]
}

export interface OrderCreateResponse {
  order: Order
}

export interface ApiErrorBody {
  error: string
}

export interface MeResponse {
  user: User | null
}

export interface AuthResponse {
  user: User
}

export interface PetsResponse {
  pets: Pet[]
}

export interface QuestionsResponse {
  questions: Question[]
}

export interface ClinicsResponse {
  clinics: Clinic[]
}

export interface ProductsResponse {
  products: Product[]
}

export interface StatsResponse {
  available_pets: number
  questions: number
  applications: number
}

export interface MessageResponse {
  message: string
}

export interface LikeResponse {
  liked: boolean
  like_count: number
}
