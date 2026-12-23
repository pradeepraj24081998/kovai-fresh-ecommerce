'use client'

import React, { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { ShoppingBag, Lock, Mail, ArrowRight, UserCheck, ShieldAlert } from 'lucide-react'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectPath = searchParams.get('redirect') || '/'

  const { setUser } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMessage('')

    try {
      const data: any = await api.post('/auth/login/', { email, password })
      setUser(data.user, data.access)
      
      // Route based on user role
      if (data.user.role === 'SUPER_ADMIN' || data.user.role === 'STORE_ADMIN' || data.user.role === 'STORE_MANAGER') {
        router.push('/admin')
      } else if (data.user.role === 'DELIVERY_EXECUTIVE') {
        router.push('/driver')
      } else {
        router.push(redirectPath)
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid email or password.')
    } finally {
      setIsLoading(false)
    }
  }

  const fillDemoAccount = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail)
    setPassword(demoPass)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2 group mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
            <ShoppingBag className="w-6 h-6 stroke-[2.2]" />
          </div>
          <span className="text-2xl font-black text-slate-900">
            Kovai<span className="text-emerald-600">Fresh</span>
          </span>
        </Link>
        <h2 className="text-xl font-black text-slate-900">
          Sign In to Your Account
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Access your grocery basket, order tracking, and exclusive discounts
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-3xl border border-slate-200/80 space-y-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md shadow-emerald-600/25 transition active:scale-[0.98] disabled:opacity-50 text-xs"
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Autofill Role Shortcuts */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              ⚡ Commercial Demo One-Click Logins
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemoAccount('admin@freshsupermarket.in', 'Admin@12345')}
                className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[11px] transition text-left"
              >
                👑 Super Admin
                <span className="block text-[10px] text-amber-700 font-normal">Full SaaS control</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('driver@freshsupermarket.in', 'Driver@12345')}
                className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 font-bold text-[11px] transition text-left"
              >
                🛵 Delivery Driver
                <span className="block text-[10px] text-blue-700 font-normal">OTP verification</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('customer@gmail.com', 'Customer@12345')}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-bold text-[11px] transition text-left"
              >
                🛒 Customer Priya
                <span className="block text-[10px] text-emerald-700 font-normal">Saved addresses</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('manager@freshsupermarket.in', 'Manager@12345')}
                className="p-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 font-bold text-[11px] transition text-left"
              >
                📦 Store Manager
                <span className="block text-[10px] text-purple-700 font-normal">Inventory & orders</span>
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-emerald-700 font-bold hover:underline">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Loading sign in...</div>}>
      <LoginContent />
    </Suspense>
  )
}
