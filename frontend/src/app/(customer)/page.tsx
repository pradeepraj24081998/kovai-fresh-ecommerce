'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { Product, Category } from '@/lib/types'
import { ProductCard } from '@/components/customer/ProductCard'
import { useLocationStore, useSearchStore, useCartStore } from '@/lib/store'
import {
  Zap,
  ArrowRight,
  Clock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Percent,
  Flame,
  ChevronRight,
  TrendingUp,
  Award,
  CheckCircle2,
  X
} from 'lucide-react'

export default function HomePage() {
  const { zone, city } = useLocationStore()
  const { openSearch } = useSearchStore()
  const { cart, setCart, openCart } = useCartStore()

  const [categories, setCategories] = useState<Category[]>([])
  const [curations, setCurations] = useState<{
    flash_deals: Product[]
    best_sellers: Product[]
    today_deals: Product[]
    featured: Product[]
  }>({
    flash_deals: [],
    best_sellers: [],
    today_deals: [],
    featured: [],
  })
  const [isLoading, setIsLoading] = useState(true)
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null)
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)

  // Countdown timer dynamically calculated from active flash deals
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 28, seconds: 45 })

  useEffect(() => {
    // Find nearest future flash_deal_end among active flash deals
    const futureEnds = curations.flash_deals
      .map(p => p.flash_deal_end ? new Date(p.flash_deal_end).getTime() : 0)
      .filter(t => t > Date.now())

    // If active flash deal has end time, tick down to that exact moment; otherwise provide a default countdown
    const targetTime = futureEnds.length > 0
      ? Math.min(...futureEnds)
      : (Date.now() + 14 * 3600 * 1000 + 28 * 60 * 1000)

    const updateTimer = () => {
      const diff = targetTime - Date.now()
      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 })
        return
      }
      const totalSec = Math.floor(diff / 1000)
      const hours = Math.floor(totalSec / 3600)
      const minutes = Math.floor((totalSec % 3600) / 60)
      const seconds = totalSec % 60
      setTimeLeft({ hours, minutes, seconds })
    }

    updateTimer()
    const timer = setInterval(updateTimer, 1000)
    return () => clearInterval(timer)
  }, [curations.flash_deals])

  useEffect(() => {
    async function loadData() {
      try {
        const [catsRes, curationsRes] = await Promise.all([
          api.get<any>('/catalog/categories/tree/'),
          api.get<any>('/catalog/products/home_curations/'),
        ])
        setCategories(catsRes || [])
        setCurations(curationsRes || { flash_deals: [], best_sellers: [], today_deals: [], featured: [] })
      } catch (err) {
        console.error("Error loading home data:", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleUsePromoCode = async () => {
    const code = 'FRESH100'
    setIsApplyingPromo(true)

    // 1. Persist coupon into localStorage so it auto-applies in Checkout
    try {
      localStorage.setItem('pending_coupon', code)
    } catch (e) {}

    // 2. Copy code to clipboard
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(code)
      }
    } catch (e) {}

    const subtotal = Number(cart?.subtotal || 0)
    if (subtotal >= 499) {
      try {
        const updatedCart = await api.post<any>('/cart/apply-coupon/', { code })
        setCart(updatedCart)
        setPromoFeedback(`Coupon FRESH100 applied! Saved ₹100.00 on your order.`)
        openCart()
        try { localStorage.removeItem('pending_coupon') } catch (e) {}
      } catch (err: any) {
        setPromoFeedback(err.message || 'Could not apply coupon.')
      } finally {
        setIsApplyingPromo(false)
      }
    } else {
      setIsApplyingPromo(false)
      if (subtotal === 0) {
        setPromoFeedback(`Code "FRESH100" activated & copied! Add ₹499+ worth of groceries to auto-apply at checkout.`)
      } else {
        const diff = (499 - subtotal).toFixed(0)
        setPromoFeedback(`Code "FRESH100" activated! Add ₹${diff} more to automatically get ₹100 OFF at checkout.`)
      }
      openCart()
    }
  }

  const formatTimer = (num: number) => String(num).padStart(2, '0')

  return (
    <div className="space-y-10 pb-12">
      {/* 1. Hero Promotional Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-900 text-white py-10 px-4 sm:px-8 sm:py-16">
        {/* Decorative ambient blurs */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-emerald-900/60 border border-emerald-400/30 rounded-full px-3.5 py-1 text-xs font-semibold text-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Supermarket Instant Delivery in {zone || city}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
              Fresh farm groceries <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-200 via-amber-200 to-yellow-300">
                delivered in 25 mins.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/90 max-w-xl mx-auto lg:mx-0">
              Handpicked farm-fresh vegetables, organic staples, dairy, cold-pressed oils and daily essentials directly to your kitchen.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <Link
                href="/products"
                className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-amber-500/25 transition active:scale-95 flex items-center gap-2 text-sm"
              >
                <span>Shop Catalog Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={openSearch}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white font-medium px-5 py-3.5 rounded-xl transition text-sm flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Search 500+ Items</span>
              </button>
            </div>

            {/* Micro perks */}
            <div className="grid grid-cols-3 gap-2 pt-4 max-w-md mx-auto lg:mx-0 border-t border-emerald-600/50 text-[11px] text-emerald-200">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>25-30 Mins</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Up to 40% Off</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>FSSAI Certified</span>
              </div>
            </div>
          </div>

          {/* Hero Visual Card / Quick Deals */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 p-5 text-white shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-400 fill-amber-400 animate-bounce" />
                  <span className="font-bold text-sm">Today&apos;s Super Saver</span>
                </div>
                <span className="text-[10px] font-extrabold bg-amber-400 text-slate-900 px-2 py-0.5 rounded-md">
                  HOT DEAL
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 text-slate-900 flex items-center gap-4 shadow-md">
                <img
                  src="https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=200&auto=format&fit=crop&q=80"
                  alt="Tomatoes"
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 truncate">Country Tomatoes (நாட்டு தக்காளி)</div>
                  <div className="text-[11px] text-slate-500">1 kg Farm Pack</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-base font-black text-emerald-700">₹32.00</span>
                    <span className="text-xs text-slate-400 line-through">₹45.00</span>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">29% OFF</span>
                  </div>
                </div>
              </div>

              {/* Promo Coupon Card */}
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-400/30 p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] text-emerald-300 uppercase tracking-wider font-semibold">Special Welcome Coupon</div>
                  <div className="text-sm font-black text-amber-300 font-mono">FRESH100</div>
                  <div className="text-[10px] text-emerald-200">Flat ₹100 off on first order above ₹499</div>
                </div>
                <button
                  type="button"
                  onClick={handleUsePromoCode}
                  disabled={isApplyingPromo}
                  className="text-xs font-bold bg-white text-emerald-900 hover:bg-amber-300 active:scale-95 px-3.5 py-2 rounded-lg transition shadow-xs whitespace-nowrap flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {cart?.coupon?.code === 'FRESH100' ? 'Applied ✓' : isApplyingPromo ? 'Applying...' : 'Use Code'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Categories */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Shop by Category
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Explore our aisle of fresh groceries and daily essentials</p>
          </div>
          <Link href="/products" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group">
            <span>View All</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group flex flex-col items-center text-center p-3 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-600/5 transition duration-200"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2.5 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition duration-200 shadow-2xs">
                <ShoppingBag className="w-7 h-7 stroke-[1.8]" />
              </div>
              <span className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-emerald-700 transition">
                {cat.name}
              </span>
              {cat.tamil_name && (
                <span className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                  {cat.tamil_name}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Flash Deals with Live Countdown */}
      {curations.flash_deals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 p-5 sm:p-7 text-white shadow-xl shadow-amber-500/10 mb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white text-amber-600 flex items-center justify-center shadow-md">
                  <Zap className="w-6 h-6 fill-amber-500" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black">Flash Grocery Deals</h2>
                  <p className="text-xs text-amber-100">Massive price drops on daily household favorites • Individual product countdowns below</p>
                </div>
              </div>

              {/* Individual Timer Indicator */}
              <div className="flex items-center gap-2 bg-slate-950/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20">
                <Clock className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold text-amber-200">
                  {curations.flash_deals.length} Active Flash Deals with Live Timers
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {curations.flash_deals.slice(0, 5).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4" />
              <span>Customer Favorites</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Best Sellers This Week
            </h2>
          </div>
          <Link href="/products?best_seller=true" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group">
            <span>See All</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {curations.best_sellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 5. Promotional Middle Banner */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-10 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 text-center md:text-left z-10">
            <span className="bg-emerald-500 text-slate-950 text-xs font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wider">
              Express Store Promise
            </span>
            <h3 className="text-2xl sm:text-3xl font-black">
              Zero compromises on farm freshness.
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-lg">
              Every tomato, leaf of spinach, and grain of rice passes strict multi-level quality inspections before reaching your doorstep.
            </p>
          </div>
          <div className="flex items-center gap-3 z-10 shrink-0">
            <Link
              href="/products?category=farm-fresh-produce"
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-6 py-3 rounded-xl transition text-xs sm:text-sm shadow-md"
            >
              Order Farm Fresh
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Today's Deals */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase tracking-wider">
              <Flame className="w-4 h-4 fill-amber-500" />
              <span>Daily Steals</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Today&apos;s Special Deals
            </h2>
          </div>
          <Link href="/products?today_deal=true" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group">
            <span>See All</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {curations.today_deals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Floating Welcome Coupon Feedback Toast */}
      {promoFeedback && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900/95 backdrop-blur-md border border-emerald-500/40 text-white p-4 rounded-2xl shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="flex-1 text-xs">
            <div className="font-bold text-emerald-400 mb-0.5">Welcome Offer Activated</div>
            <p className="text-slate-200 leading-relaxed">{promoFeedback}</p>
          </div>
          <button
            onClick={() => setPromoFeedback(null)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
