'use client'

import React, { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { Product, ProductVariant } from '@/lib/types'
import { formatINR } from '@/lib/utils'
import { useCartStore } from '@/lib/store'
import { ProductCard } from '@/components/customer/ProductCard'
import {
  Star,
  Plus,
  Minus,
  ShoppingBag,
  Clock,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  Zap
} from 'lucide-react'

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const slug = resolvedParams.slug

  const [product, setProduct] = useState<Product | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [recommendations, setRecommendations] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeImg, setActiveImg] = useState<string>('')
  const [flashTimeLeft, setFlashTimeLeft] = useState<string | null>(null)

  const { cart, setCart, openCart } = useCartStore()

  useEffect(() => {
    if (!product?.is_flash_deal || !product?.flash_deal_end) {
      setFlashTimeLeft(null)
      return
    }
    const target = new Date(product.flash_deal_end).getTime()
    const update = () => {
      const diff = target - Date.now()
      if (diff <= 0) {
        setFlashTimeLeft('Deal Expired')
        return
      }
      const totalSec = Math.floor(diff / 1000)
      const hours = Math.floor(totalSec / 3600)
      const minutes = Math.floor((totalSec % 3600) / 60)
      const seconds = totalSec % 60
      const hStr = String(hours).padStart(2, '0')
      const mStr = String(minutes).padStart(2, '0')
      const sStr = String(seconds).padStart(2, '0')
      setFlashTimeLeft(`${hStr}h ${mStr}m ${sStr}s`)
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [product?.is_flash_deal, product?.flash_deal_end])

  useEffect(() => {
    async function loadProduct() {
      setIsLoading(true)
      try {
        const data = await api.get<Product>(`/catalog/products/${slug}/`)
        setProduct(data)
        setActiveImg(data.primary_image || '')
        if (data.variants && data.variants.length > 0) {
          setSelectedVariant(data.variants[0])
        }

        // Load recommendations
        const recs = await api.get<Product[]>(`/catalog/products/${slug}/recommendations/`)
        setRecommendations(recs || [])
      } catch (err) {
        console.error("Failed to load product details:", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadProduct()
  }, [slug])

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 animate-pulse space-y-8">
        <div className="h-6 bg-slate-200 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="aspect-square bg-slate-200 rounded-3xl" />
          <div className="space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-4 bg-slate-200 rounded w-1/2" />
            <div className="h-10 bg-slate-200 rounded w-1/3" />
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Product Not Found</h2>
        <p className="text-xs text-slate-500 mt-1">The requested supermarket item does not exist or has been removed.</p>
        <Link href="/products" className="mt-4 inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl">
          Back to Catalog
        </Link>
      </div>
    )
  }

  const currentPrice = selectedVariant ? Number(selectedVariant.selling_price) : Number(product.selling_price)
  const currentMrp = selectedVariant ? Number(selectedVariant.mrp) : Number(product.mrp)
  const discount = currentMrp > currentPrice ? Math.round(((currentMrp - currentPrice) / currentMrp) * 100) : 0
  const isAvailable = product.stock_quantity > 0

  const cartItem = cart?.items.find(
    item => item.product.id === product.id &&
    (!selectedVariant || item.variant?.id === selectedVariant.id)
  )

  const handleAddToCart = async () => {
    try {
      const updatedCart = await api.post<any>('/cart/add/', {
        product_id: product.id,
        variant_id: selectedVariant?.id,
        quantity: 1,
      })
      setCart(updatedCart)
      openCart()
    } catch (err: any) {
      alert(err.message || 'Failed to add item')
    }
  }

  const handleUpdateQty = async (newQty: number) => {
    if (!cartItem) return
    try {
      const updatedCart = await api.patch<any>(`/cart/items/${cartItem.id}/`, { quantity: newQty })
      setCart(updatedCart)
    } catch (err: any) {
      alert(err.message || 'Failed to update item')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-emerald-700">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-emerald-700">Catalog</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-800 font-semibold truncate">{product.name}</span>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        {/* Left: Images */}
        <div className="space-y-4">
          <div className="aspect-square rounded-3xl bg-white border border-slate-200/80 p-6 flex items-center justify-center overflow-hidden shadow-sm">
            {activeImg ? (
              <img src={activeImg} alt={product.name} className="max-h-full object-contain" />
            ) : (
              <ShoppingBag className="w-20 h-20 text-slate-300" />
            )}
          </div>
        </div>

        {/* Right: Info */}
        <div className="space-y-6">
          <div>
            {product.brand_name && (
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60 inline-block mb-2">
                {product.brand_name}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
              {product.name}
            </h1>
            {product.tamil_name && (
              <p className="text-sm font-medium text-slate-500 mt-1">
                {product.tamil_name}
              </p>
            )}

            {/* Rating & SKU */}
            <div className="flex items-center gap-3 mt-3 text-xs text-slate-500">
              <div className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{product.rating}</span>
                <span className="text-slate-400 font-normal">({product.review_count} ratings)</span>
              </div>
              <span>•</span>
              <span className="font-mono text-slate-400">SKU: {product.sku}</span>
            </div>
          </div>

          {/* Individual Flash Deal Banner */}
          {product.is_flash_deal && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white shadow-lg shadow-amber-500/15 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white text-amber-600 flex items-center justify-center font-bold shadow-xs shrink-0">
                  <Zap className="w-5 h-5 fill-amber-500" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-100">Special Flash Deal</div>
                  <div className="text-sm font-black">Limited-Time Discount</div>
                </div>
              </div>
              {flashTimeLeft && (
                <div className="text-right shrink-0">
                  <div className="text-[10px] uppercase font-bold text-amber-100 mb-0.5">Offer Ends In</div>
                  <div className="font-mono font-black text-sm bg-slate-950/45 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/20 text-amber-200">
                    {flashTimeLeft}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pricing Box */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-slate-900">
                {formatINR(currentPrice)}
              </span>
              {currentMrp > currentPrice && (
                <>
                  <span className="text-sm text-slate-400 line-through font-semibold">
                    MRP {formatINR(currentMrp)}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              Inclusive of all taxes (GST {product.gst_percentage}%)
            </div>
          </div>

          {/* Variant Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Select Pack / Quantity
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`text-xs px-3.5 py-2 rounded-xl border font-bold transition ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="block text-[10px] text-slate-400 font-normal mt-0.5">
                        {formatINR(v.selling_price)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Stock & Action */}
          <div className="pt-2 flex items-center gap-4">
            {isAvailable ? (
              cartItem ? (
                <div className="flex items-center rounded-2xl bg-emerald-700 text-white shadow-md p-1">
                  <button
                    onClick={() => handleUpdateQty(cartItem.quantity - 1)}
                    className="p-2 hover:bg-emerald-800 rounded-xl transition active:scale-95"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-black">{cartItem.quantity} In Basket</span>
                  <button
                    onClick={() => handleUpdateQty(cartItem.quantity + 1)}
                    className="p-2 hover:bg-emerald-800 rounded-xl transition active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAddToCart}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3.5 rounded-2xl shadow-lg shadow-emerald-600/25 transition active:scale-95 text-sm"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Basket</span>
                </button>
              )
            ) : (
              <span className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 px-4 py-2.5 rounded-xl">
                Currently Out of Stock
              </span>
            )}
          </div>

          {/* Guarantees */}
          <div className="grid grid-cols-3 gap-3 pt-6 border-t border-slate-200 text-[11px] text-slate-600">
            <div className="flex flex-col items-center text-center p-2 rounded-xl bg-white border border-slate-100">
              <Clock className="w-4 h-4 text-emerald-600 mb-1" />
              <span className="font-bold text-slate-800">30-Min Delivery</span>
              <span className="text-slate-400 text-[10px]">Express doorstep</span>
            </div>
            <div className="flex flex-col items-center text-center p-2 rounded-xl bg-white border border-slate-100">
              <ShieldCheck className="w-4 h-4 text-emerald-600 mb-1" />
              <span className="font-bold text-slate-800">Fresh Guarantee</span>
              <span className="text-slate-400 text-[10px]">100% replacement</span>
            </div>
            <div className="flex flex-col items-center text-center p-2 rounded-xl bg-white border border-slate-100">
              <RotateCcw className="w-4 h-4 text-emerald-600 mb-1" />
              <span className="font-bold text-slate-800">Easy Returns</span>
              <span className="text-slate-400 text-[10px]">At your doorstep</span>
            </div>
          </div>

          {/* Description */}
          {product.short_description && (
            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
                Product Details
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {product.short_description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recommended Products */}
      {recommendations.length > 0 && (
        <section className="pt-8 border-t border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            Frequently Bought Together
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {recommendations.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
