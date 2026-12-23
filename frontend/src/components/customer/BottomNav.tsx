'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCartStore, useSearchStore, useAuthStore } from '@/lib/store'
import { Home, Grid, Search, ShoppingBag, User } from 'lucide-react'

export const BottomNav: React.FC = () => {
  const pathname = usePathname()
  const { cart, toggleCart } = useCartStore()
  const { openSearch } = useSearchStore()
  const { user } = useAuthStore()

  const isActive = (path: string) => pathname === path

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2 px-3 flex items-center justify-around shadow-lg">
      <Link
        href="/"
        className={`flex flex-col items-center gap-1 transition ${
          isActive('/') ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <Home className="w-5 h-5 stroke-[2]" />
        <span className="text-[10px]">Home</span>
      </Link>

      <Link
        href="/products"
        className={`flex flex-col items-center gap-1 transition ${
          isActive('/products') ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <Grid className="w-5 h-5 stroke-[2]" />
        <span className="text-[10px]">Categories</span>
      </Link>

      <button
        onClick={openSearch}
        className="flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 transition"
      >
        <Search className="w-5 h-5 stroke-[2]" />
        <span className="text-[10px]">Search</span>
      </button>

      <button
        onClick={toggleCart}
        className="relative flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 transition"
      >
        <div className="relative">
          <ShoppingBag className="w-5 h-5 stroke-[2]" />
          {(cart?.item_count || 0) > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
              {cart?.item_count}
            </span>
          )}
        </div>
        <span className="text-[10px]">Cart</span>
      </button>

      <Link
        href={user ? "/account" : "/login"}
        className={`flex flex-col items-center gap-1 transition ${
          pathname.startsWith('/account') || pathname.startsWith('/login') ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <User className="w-5 h-5 stroke-[2]" />
        <span className="text-[10px]">{user ? 'Account' : 'Sign In'}</span>
      </Link>
    </nav>
  )
}
