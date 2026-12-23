'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { useLocationStore, useCartStore, useAuthStore, useSearchStore } from '@/lib/store'
import { api } from '@/lib/api'
import { formatINR } from '@/lib/utils'
import {
  MapPin,
  Search,
  ShoppingBag,
  User,
  ChevronDown,
  Sparkles,
  Truck,
  ShieldCheck,
  LogOut,
  SlidersHorizontal,
} from 'lucide-react'

export const Header: React.FC = () => {
  const { city, pincode, zone, openLocationModal } = useLocationStore()
  const { cart, setCart, toggleCart } = useCartStore()
  const { user, token, logout, initAuth } = useAuthStore()
  const { openSearch } = useSearchStore()

  useEffect(() => {
    initAuth()
    // Fetch user cart
    api.get<any>('/cart/')
      .then(res => setCart(res))
      .catch(() => {})
  }, [setCart, initAuth])

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Top Banner */}
      <div className="bg-emerald-900 text-emerald-100 text-[11px] font-medium py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-700/80 text-white font-bold px-1.5 py-0.5 rounded text-[10px]">EXPRESS</span>
            <span>Farm-fresh groceries delivered to your door in 25-30 minutes!</span>
          </div>
          <div className="hidden md:flex items-center gap-5 text-emerald-200">
            <span className="flex items-center gap-1 font-medium">
              <Sparkles className="w-3 h-3 text-amber-300" /> Free Express Delivery above ₹300
            </span>
            <span className="flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3 h-3 text-emerald-300" /> 100% Quality Guarantee
            </span>
            <span className="text-emerald-300/80 font-medium">
              Support: 1800-419-3333
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo & Location */}
        <div className="flex items-center gap-4 shrink-0">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/30 group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-1">
                Kovai<span className="text-emerald-600">Fresh</span>
              </span>
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                SUPERMARKET
              </span>
            </div>
          </Link>

          {/* Location Selector Trigger */}
          <button
            onClick={openLocationModal}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition"
          >
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="max-w-[170px]">
              <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                Delivering to
              </div>
              <div className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1">
                <span>{zone || city}</span>
                <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
              </div>
            </div>
          </button>
        </div>

        {/* Search Bar Input Trigger */}
        <div className="flex-1 max-w-xl">
          <button
            onClick={openSearch}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-100/90 hover:bg-slate-100 border border-slate-200/60 text-slate-400 hover:text-slate-600 transition text-sm text-left shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <Search className="w-4 h-4 text-slate-400" />
              <span className="text-xs sm:text-sm">Search for atta, rice, fresh tomatoes, milk...</span>
            </div>
            <kbd className="hidden md:inline-block text-[10px] font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-400 shadow-2xs">
              /
            </kbd>
          </button>
        </div>

        {/* Right Actions: Account & Cart */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Account */}
          {user ? (
            <div className="relative group">
              <Link
                href="/account"
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 transition"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                  {user.first_name ? user.first_name[0] : 'U'}
                </div>
                <div className="hidden lg:block text-left text-xs">
                  <div className="font-bold text-slate-900">{user.first_name || 'My Account'}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{user.role}</div>
                </div>
              </Link>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 transition"
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          {/* Cart Trigger */}
          <button
            onClick={toggleCart}
            className="flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition active:scale-95"
            aria-label="View Cart"
          >
            <div className="relative">
              <ShoppingBag className="w-4 h-4" />
              {(cart?.item_count || 0) > 0 && (
                <span className="absolute -top-2 -right-2 bg-amber-400 text-slate-950 text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {cart?.item_count}
                </span>
              )}
            </div>
            <div className="hidden sm:flex flex-col text-left leading-none">
              <span className="text-[10px] opacity-85">{cart?.item_count || 0} Items</span>
              <span className="text-xs">{formatINR(cart?.grand_total || 0)}</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  )
}
