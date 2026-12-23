'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuthStore, useCartStore } from '@/lib/store'
import { Order, Address } from '@/lib/types'
import { formatINR, formatDate } from '@/lib/utils'
import {
  User,
  ShoppingBag,
  Wallet,
  Award,
  MapPin,
  LogOut,
  RotateCcw,
  ChevronRight,
  ExternalLink
} from 'lucide-react'

export default function AccountPage() {
  const router = useRouter()
  const { user, logout, initAuth } = useAuthStore()
  const { setCart, openCart } = useCartStore()

  const [profile, setProfile] = useState<any>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [addresses, setAddresses] = useState<Address[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    initAuth()
    const token = localStorage.getItem('access_token')
    if (!token) {
      router.push('/login?redirect=/account')
      return
    }

    async function loadAccountData() {
      try {
        const [prof, ords, addrs] = await Promise.all([
          api.get<any>('/customers/profiles/me/'),
          api.get<any>('/orders/orders/'),
          api.get<any>('/customers/addresses/'),
        ])
        setProfile(prof)
        setOrders(ords.results || ords || [])
        setAddresses(addrs.results || addrs || [])
      } catch (err) {
        console.error("Failed to load account:", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadAccountData()
  }, [router, initAuth])

  const handleReorder = async (orderNumber: string) => {
    try {
      const res: any = await api.post(`/orders/orders/${orderNumber}/reorder/`)
      // Refresh cart
      const updatedCart = await api.get<any>('/cart/')
      setCart(updatedCart)
      openCart()
    } catch (err: any) {
      alert(err.message || 'Failed to reorder')
    }
  }

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        Loading customer account...
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Profile Header Card */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-center md:text-left">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-2xl shadow-md shadow-emerald-600/20">
            {profile?.first_name ? profile.first_name[0] : 'U'}
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">
              {profile?.first_name} {profile?.last_name}
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{profile?.email}</p>
            {profile?.phone && (
              <p className="text-xs text-slate-400 font-mono mt-0.5">Ph: {profile.phone}</p>
            )}
          </div>
        </div>

        {/* Quick Stats: Wallet & Loyalty */}
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/60 text-center min-w-[120px]">
            <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-0.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Wallet</span>
            </div>
            <div className="text-lg font-black text-emerald-900">
              {formatINR(profile?.wallet_balance || 0)}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/60 text-center min-w-[120px]">
            <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-amber-800 uppercase tracking-wider mb-0.5">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>Points</span>
            </div>
            <div className="text-lg font-black text-amber-900">
              {profile?.loyalty_points || 0} pts
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-3 rounded-2xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 transition"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Orders Section */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">My Supermarket Orders ({orders.length})</h2>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            You haven&apos;t placed any orders yet.
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      #{o.order_number}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      o.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {o.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatDate(o.created_at)} • <span className="font-semibold text-slate-800">{formatINR(o.total_amount)}</span> ({o.payment_method})
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleReorder(o.order_number)}
                    className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-2 rounded-xl transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Buy Again</span>
                  </button>
                  <Link
                    href={`/orders/${o.order_number}`}
                    className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-2 rounded-xl transition"
                  >
                    <span>Track</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Addresses Section */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <MapPin className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Saved Addresses</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {addresses.map((addr) => (
            <div key={addr.id} className="p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">{addr.recipient_name}</span>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded uppercase">
                  {addr.type}
                </span>
              </div>
              <div className="text-slate-500">
                {addr.house_flat_no}, {addr.apartment_road}, {addr.city} - {addr.pincode}
              </div>
              <div className="font-mono text-slate-400 text-[11px]">Ph: {addr.phone}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
