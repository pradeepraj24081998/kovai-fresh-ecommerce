'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Product, ProductVariant } from '@/lib/types'
import { formatINR } from '@/lib/utils'
import { useCartStore } from '@/lib/store'
import { api } from '@/lib/api'
import { Plus, Minus, Star, ShoppingBag, Zap, ChevronDown, Clock } from 'lucide-react'

interface ProductCardProps {
  product: Product
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { cart, setCart, openCart } = useCartStore()
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product.variants && product.variants.length > 0 ? product.variants[0] : undefined
  )
  const [isUpdating, setIsUpdating] = useState(false)

  // Individual Product Flash Deal Countdown
  const [flashTimeLeft, setFlashTimeLeft] = useState<string | null>(null)

  React.useEffect(() => {
    if (!product.is_flash_deal || !product.flash_deal_end) {
      setFlashTimeLeft(null)
      return
    }

    const target = new Date(product.flash_deal_end).getTime()

    const updateTimer = () => {
      const now = Date.now()
      const diff = target - now
      if (diff <= 0) {
        setFlashTimeLeft('Deal Expired')
        return
      }

      const totalSec = Math.floor(diff / 1000)
      const hours = Math.floor(totalSec / 3600)
      const minutes = Math.floor((totalSec % 3600) / 60)
      const seconds = totalSec % 60

      if (hours > 24) {
        const days = Math.floor(hours / 24)
        const remH = hours % 24
        setFlashTimeLeft(`${days}d ${remH}h left`)
      } else {
        const hStr = String(hours).padStart(2, '0')
        const mStr = String(minutes).padStart(2, '0')
        const sStr = String(seconds).padStart(2, '0')
        setFlashTimeLeft(`${hStr}:${mStr}:${sStr}`)
      }
    }

    updateTimer()
    const timer = setInterval(updateTimer, 1000)
    return () => clearInterval(timer)
  }, [product.is_flash_deal, product.flash_deal_end])

  // Find if this item or variant is in cart
  const cartItem = cart?.items.find(
    item => item.product.id === product.id &&
    (!selectedVariant || item.variant?.id === selectedVariant.id)
  )

  const currentPrice = selectedVariant ? Number(selectedVariant.selling_price) : Number(product.selling_price)
  const currentMrp = selectedVariant ? Number(selectedVariant.mrp) : Number(product.mrp)
  const discount = currentMrp > currentPrice ? Math.round(((currentMrp - currentPrice) / currentMrp) * 100) : 0
  const isAvailable = product.stock_quantity > 0

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsUpdating(true)
    try {
      const updatedCart = await api.post<any>('/cart/add/', {
        product_id: product.id,
        variant_id: selectedVariant?.id,
        quantity: 1,
      })
      setCart(updatedCart)
      openCart()
    } catch (err: any) {
      alert(err.message || 'Could not add to cart')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleUpdateQty = async (e: React.MouseEvent, newQty: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (!cartItem) return
    setIsUpdating(true)
    try {
      const updatedCart = await api.patch<any>(`/cart/items/${cartItem.id}/`, {
        quantity: newQty,
      })
      setCart(updatedCart)
    } catch (err: any) {
      alert(err.message || 'Could not update quantity')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-600/5 transition-all duration-300">
      <Link href={`/products/${product.slug}`} className="block">
        {/* Badges */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 items-start">
          {discount > 0 && (
            <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
              {discount}% OFF
            </span>
          )}
          {product.is_flash_deal && (
            <div className="flex flex-col gap-1 items-start">
              <span className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm animate-pulse-subtle">
                <Zap className="w-2.5 h-2.5 fill-white" /> FLASH DEAL
              </span>
              {flashTimeLeft && (
                <span className="bg-slate-950/90 backdrop-blur-xs text-amber-300 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 border border-amber-400/40 shadow-xs">
                  <Clock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                  <span>{flashTimeLeft}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Product Image */}
        <div className="relative aspect-square w-full rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden mb-3">
          {product.primary_image ? (
            <img
              src={product.primary_image}
              alt={product.name}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="text-slate-300 flex flex-col items-center gap-1">
              <ShoppingBag className="w-8 h-8" />
              <span className="text-[10px]">Grocery</span>
            </div>
          )}

          {!isAvailable && (
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center">
              <span className="bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-md">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Weight & Rating */}
        <div className="flex items-center justify-between gap-1 text-xs text-slate-500 mb-1">
          <span className="font-medium bg-slate-100 px-2 py-0.5 rounded-md text-[11px] text-slate-700">
            {selectedVariant ? selectedVariant.name : product.weight_or_volume}
          </span>
          <div className="flex items-center gap-1 text-amber-500 font-bold text-[11px]">
            <Star className="w-3 h-3 fill-amber-400" />
            <span>{product.rating}</span>
          </div>
        </div>

        {/* Product Title */}
        <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition mb-0.5">
          {product.name}
        </h3>
        {product.tamil_name && (
          <p className="text-xs text-slate-500 line-clamp-1 mb-2">
            {product.tamil_name}
          </p>
        )}
      </Link>

      {/* Footer: Price and Add / Quantity Controller */}
      <div className="mt-2 pt-2 border-t border-slate-100">
        {/* Variants selector if available */}
        {product.variants && product.variants.length > 1 && (
          <div className="mb-2">
            <select
              value={selectedVariant?.id}
              onChange={(e) => {
                const v = product.variants?.find(x => x.id === e.target.value)
                setSelectedVariant(v)
              }}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} - {formatINR(v.selling_price)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          {/* Price */}
          <div>
            <div className="text-base font-bold text-slate-900 leading-none">
              {formatINR(currentPrice)}
            </div>
            {currentMrp > currentPrice && (
              <div className="text-xs text-slate-400 line-through mt-0.5">
                {formatINR(currentMrp)}
              </div>
            )}
          </div>

          {/* Action button */}
          {isAvailable ? (
            cartItem ? (
              <div className="flex items-center rounded-xl bg-emerald-700 text-white shadow-sm overflow-hidden">
                <button
                  onClick={(e) => handleUpdateQty(e, cartItem.quantity - 1)}
                  disabled={isUpdating}
                  className="px-2 py-1.5 hover:bg-emerald-800 transition active:scale-95 disabled:opacity-50"
                  aria-label="Decrease"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-bold">{cartItem.quantity}</span>
                <button
                  onClick={(e) => handleUpdateQty(e, cartItem.quantity + 1)}
                  disabled={isUpdating}
                  className="px-2 py-1.5 hover:bg-emerald-800 transition active:scale-95 disabled:opacity-50"
                  aria-label="Increase"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleAddToCart}
                disabled={isUpdating}
                className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-300/80 hover:border-emerald-600 text-xs font-bold px-3 py-2 rounded-xl transition duration-200 shadow-xs active:scale-95 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD</span>
              </button>
            )
          ) : (
            <span className="text-[11px] font-medium text-slate-400">Unavailable</span>
          )}
        </div>
      </div>
    </div>
  )
}
