export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  role: string
  avatar?: string
}

export interface Address {
  id: string
  type: 'HOME' | 'WORK' | 'OTHER'
  is_default: boolean
  recipient_name: string
  phone: string
  house_flat_no: string
  apartment_road: string
  landmark?: string
  city: string
  state: string
  pincode: string
  latitude?: number
  longitude?: number
}

export interface Category {
  id: string
  name: string
  tamil_name: string
  slug: string
  parent?: string
  image?: string
  icon_name: string
  is_featured: boolean
  children?: Category[]
}

export interface Brand {
  id: string
  name: string
  slug: string
  logo?: string
  is_featured: boolean
}

export interface ProductVariant {
  id: string
  name: string
  sku: string
  mrp: number | string
  selling_price: number | string
  stock_quantity: number
  is_default: boolean
}

export interface Product {
  id: string
  name: string
  tamil_name: string
  slug: string
  sku: string
  barcode?: string
  short_description?: string
  long_description?: string
  category: string
  category_name: string
  brand?: string
  brand_name?: string
  unit: string
  weight_or_volume: string
  mrp: number | string
  selling_price: number | string
  discount_percentage: number
  gst_percentage: number | string
  stock_quantity: number
  is_in_stock: boolean
  is_low_stock: boolean
  is_active: boolean
  is_featured: boolean
  is_best_seller: boolean
  is_new_arrival: boolean
  is_today_deal: boolean
  is_flash_deal: boolean
  flash_deal_end?: string
  rating: number | string
  review_count: number
  primary_image?: string
  variants?: ProductVariant[]
}

export interface CartItem {
  id: string
  product: Product
  variant?: ProductVariant
  quantity: number
  unit_price: number | string
  total_price: number | string
  is_in_stock: boolean
}

export interface Coupon {
  id: string
  code: string
  description: string
  discount_type: string
  discount_value: number | string
  min_order_value: number | string
  max_discount_amount?: number | string
}

export interface Cart {
  id: string
  items: CartItem[]
  coupon?: Coupon
  delivery_slot?: string
  delivery_date?: string
  item_count: number
  subtotal: number | string
  delivery_fee: number | string
  tax_amount: number | string
  discount_amount: number | string
  grand_total: number | string
}

export interface DeliverySlot {
  id: string
  name: string
  start_time: string
  end_time: string
  max_orders_per_day: number
  is_active: boolean
  is_available?: boolean
  startTime?: string
  endTime?: string
}

export interface OrderItem {
  id: string
  product: string
  product_name: string
  variant_name?: string
  unit_price: number | string
  quantity: number
  tax_rate: number | string
  tax_amount: number | string
  total_price: number | string
  hsn_code?: string
}

export interface OrderTimeline {
  id: string
  status: string
  notes?: string
  created_by_name?: string
  created_at: string
}

export interface Order {
  id: string
  order_number: string
  status: string
  payment_status: string
  payment_method: string
  customer_name: string
  customer_phone: string
  customer_email?: string
  shipping_address?: Address
  delivery_slot?: DeliverySlot
  slot_name?: string
  delivery_date: string
  delivery_otp?: string
  item_count?: number
  subtotal: number | string
  delivery_fee: number | string
  tax_amount: number | string
  discount_amount: number | string
  total_amount: number | string
  coupon_code?: string
  special_instructions?: string
  invoice_number?: string
  items?: OrderItem[]
  timeline?: OrderTimeline[]
  assigned_driver?: {
    id: string
    name: string
    phone: string
    vehicle: string
    status: string
  }
  created_at: string
}

export interface StoreSettings {
  store_name: string
  tagline: string
  support_phone: string
  support_email: string
  address: string
  city: string
  state: string
  pincode: string
  gstin: string
  fssai_license: string
  currency_symbol: string
  delivery_charge: number | string
  free_delivery_threshold: number | string
  min_order_amount: number | string
  is_store_open: boolean
}
