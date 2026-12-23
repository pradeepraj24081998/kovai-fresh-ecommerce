'use client'

import React, { useState } from 'react'
import { useCartStore } from '@/lib/store'
import { api } from '@/lib/api'
import { formatINR } from '@/lib/utils'
import Link from 'next/link'
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Tag, Sparkles, CheckCircle2 } from 'lucide-react'

export const CartDrawer: React.FC = () => {
  const { cart, isOpen, closeCart, setCart } = useCartStore()
  const [couponInput, setCouponInput] = useState('')
  const [couponError, setCouponError] = useState('')
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)
  const [storeSettings, setStoreSettings] = useState<any>(null)

  React.useEffect(() => {
    if (isOpen) {
      api.get<any>('/settings/store/')
        .then(res => setStoreSettings(res))
        .catch(() => {})
    }
  }, [isOpen])

  // Auto-apply saved coupon from homepage if cart is eligible
  React.useEffect(() => {
    const pending = typeof window !== 'undefined' ? localStorage.getItem('pending_coupon') : null
    if (pending && cart && !cart.coupon && Number(cart.subtotal || 0) >= 499) {
      api.post<any>('/cart/apply-coupon/', { code: pending })
        .then(updated => {
          setCart(updated)
          try { localStorage.removeItem('pending_coupon') } catch (e) {}
        })
        .catch(() => {})
    }
  }, [cart?.subtotal, cart?.coupon])

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    try {
      const updatedCart = await api.patch<any>(`/cart/items/${itemId}/`, { quantity: newQty })
      setCart(updatedCart)
    } catch (err: any) {
      alert(err.message || 'Failed to update item')
    }
  }

  const handleRemoveItem = async (itemId: string) => {
    try {
      const updatedCart = await api.delete<any>(`/cart/items/${itemId}/`)
      setCart(updatedCart)
    } catch (err: any) {
      alert(err.message || 'Failed to remove item')
    }
  }

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!couponInput) return
    setIsApplyingCoupon(true)
    setCouponError('')
    try {
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code: couponInput })
      setCart(updatedCart)
      setCouponInput('')
      try { localStorage.removeItem('pending_coupon') } catch (e) {}
    } catch (err: any) {
      setCouponError(err.message || 'Invalid coupon code')
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleApplyQuickCoupon = async (code: string) => {
    setIsApplyingCoupon(true)
    setCouponError('')
    try {
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code })
      setCart(updatedCart)
      setCouponInput('')
      try { localStorage.removeItem('pending_coupon') } catch (e) {}
    } catch (err: any) {
      setCouponError(err.message || `Could not apply ${code}`)
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleRemoveCoupon = async () => {
    try {
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code: '' })
      setCart(updatedCart)
    } catch (err: any) {
      // ignore
    }
  }

  if (!isOpen) return null

  const items = cart?.items || []
  const subtotal = Number(cart?.subtotal || 0)
  const freeThreshold = Number(storeSettings?.free_delivery_threshold || 300)
  const minOrderAmount = Number(storeSettings?.min_order_amount || 0)
  const isBelowMinOrder = minOrderAmount > 0 && subtotal < minOrderAmount
  const amountToFreeDelivery = Math.max(0, freeThreshold - subtotal)
  const freeDeliveryProgress = Math.min(100, (subtotal / freeThreshold) * 100)

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col h-full z-10 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              My Grocery Basket ({cart?.item_count || 0})
            </h2>
          </div>
          <button
            onClick={closeCart}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Bar */}
        <div className="bg-emerald-50 p-3 border-b border-emerald-100/60">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900 mb-1.5">
            {amountToFreeDelivery > 0 ? (
              <span>Add <strong className="text-emerald-700">{formatINR(amountToFreeDelivery)}</strong> more for <strong>FREE Delivery!</strong></span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> You unlocked FREE Express Delivery!
              </span>
            )}
          </div>
          <div className="w-full h-1.5 bg-emerald-200/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-500"
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>

        {/* Items list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 mb-4">
                <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Your basket is empty</h3>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                Explore fresh fruits, vegetables, daily essentials, and snacks to fill up your basket.
              </p>
              <button
                onClick={closeCart}
                className="mt-5 bg-emerald-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="pt-3 first:pt-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                    {item.product.primary_image ? (
                      <img src={item.product.primary_image} alt={item.product.name} className="w-full h-full object-cover" />
                    ) : (
                      <ShoppingBag className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-slate-900 line-clamp-1">
                      {item.product.name}
                    </h4>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {item.variant ? item.variant.name : item.product.weight_or_volume}
                    </div>
                    <div className="text-xs font-bold text-emerald-700 mt-0.5">
                      {formatINR(item.unit_price)}
                    </div>
                  </div>
                </div>

                {/* Quantity adjuster */}
                <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 text-slate-800 shrink-0">
                  <button
                    onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                    className="p-1 hover:text-emerald-700 transition"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-bold">{item.quantity}</span>
                  <button
                    onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                    className="p-1 hover:text-emerald-700 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Bill & Checkout */}
        {items.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
            {/* Coupon Box */}
            {cart?.coupon ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="text-xs font-bold text-emerald-800">
                      Code &quot;{cart.coupon.code}&quot; Applied!
                    </div>
                    <div className="text-[11px] text-emerald-600">
                      Saved {formatINR(cart.discount_amount)}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleRemoveCoupon}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter coupon (e.g. FRESH100)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={isApplyingCoupon || !couponInput}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyQuickCoupon('FRESH100')}
                    disabled={isApplyingCoupon}
                    className="text-[11px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 px-2.5 py-0.5 rounded-lg font-medium flex items-center gap-1 transition"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Apply <strong>FRESH100</strong> (Flat ₹100 OFF)</span>
                  </button>
                </div>
              </div>
            )}
            {couponError && <p className="text-[11px] text-rose-600">{couponError}</p>}

            {/* Bill Details */}
            <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-200">
              <div className="flex justify-between">
                <span>Item Subtotal</span>
                <span className="font-semibold text-slate-800">{formatINR(cart?.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span>
                  {Number(cart?.delivery_fee) === 0 ? (
                    <span className="text-emerald-600 font-bold">FREE</span>
                  ) : (
                    formatINR(cart?.delivery_fee)
                  )}
                </span>
              </div>
              {Number(cart?.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(cart?.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span className="text-emerald-700 text-base">{formatINR(cart?.grand_total)}</span>
              </div>
            </div>

            {/* Minimum Order Warning */}
            {isBelowMinOrder && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <span className="font-bold block">Minimum order amount of {formatINR(minOrderAmount)} required.</span>
                <span className="text-[11px] text-amber-700">Please add {formatINR(minOrderAmount - subtotal)} more to proceed to checkout.</span>
              </div>
            )}

            {/* Checkout Button */}
            {isBelowMinOrder ? (
              <button
                disabled
                className="w-full flex items-center justify-center gap-2 bg-slate-200 text-slate-500 text-sm font-bold py-3.5 rounded-xl cursor-not-allowed"
              >
                <span>Min. Order {formatINR(minOrderAmount)} Required</span>
              </button>
            ) : (
              <Link
                href="/checkout"
                onClick={closeCart}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
