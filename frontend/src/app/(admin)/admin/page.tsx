'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { formatINR, downloadCSV } from '@/lib/utils'
import { IconChip } from '@/components/admin/IconChip'
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Users,
  Clock,
  ArrowUpRight,
  Package,
  Layers,
  Truck,
  BarChart3,
  Maximize2,
  X,
  Download,
  Calendar,
  RefreshCw,
  Sparkles,
  Zap,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  FileSpreadsheet,
  Activity
} from 'lucide-react'

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showRevenueModal, setShowRevenueModal] = useState(false)
  const [selectedDayDetail, setSelectedDayDetail] = useState<any>(null)
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('')
  const [rangeLabel, setRangeLabel] = useState<'Today' | '7D' | '30D' | 'Custom'>('7D')

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const loadData = async (isManual = false) => {
    if (isManual) setIsRefreshing(true)
    else setIsLoading(true)
    setError(null)

    try {
      const res = await api.get<any>('/reports/dashboard/')
      setData(res)
      setLastRefreshedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    } catch (err: any) {
      console.error("Failed to load dashboard:", err)
      setError(err.message || "Failed to load dashboard analytics.")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="kf-skeleton h-7 w-64" />
            <div className="kf-skeleton h-4 w-48" />
          </div>
          <div className="flex gap-2">
            <div className="kf-skeleton h-9 w-24 rounded-[10px]" />
            <div className="kf-skeleton h-9 w-36 rounded-[10px]" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white border border-[#E6EAF0] rounded-[14px] p-4 space-y-3">
              <div className="flex justify-between">
                <div className="kf-skeleton h-3 w-20" />
                <div className="kf-skeleton h-8 w-8 rounded-[10px]" />
              </div>
              <div className="kf-skeleton h-7 w-24" />
              <div className="kf-skeleton h-3 w-28" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#E6EAF0] rounded-[14px] p-6 h-80 kf-skeleton" />
          <div className="lg:col-span-4 bg-white border border-[#E6EAF0] rounded-[14px] p-6 h-80 kf-skeleton" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <div className="inline-flex p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h3 className="text-base font-semibold text-[#0F172A]">Administrative Access Required</h3>
        <p className="text-sm text-[#64748B] leading-relaxed">
          {error.includes("Authentication") || error.includes("401") || error.includes("permission")
            ? "Your session has expired or your account does not possess supermarket admin privileges."
            : error}
        </p>
        <div className="pt-2">
          <Link
            href="/login?redirect=/admin"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-[10px] text-xs font-semibold shadow-sm transition"
          >
            Sign In with Admin Account
          </Link>
        </div>
      </div>
    )
  }

  const overview = data?.overview || {}
  const salesTrend = data?.sales_trend || []
  const categorySales = data?.category_sales || []
  const topProducts = data?.top_products || []

  // Max revenue for trend chart scaling
  const maxRevenue = Math.max(...salesTrend.map((d: any) => Number(d.revenue) || 0), 100)

  // Computed 7-Day Revenue Analytics
  const total7dRevenue = salesTrend.reduce((acc: number, curr: any) => acc + (Number(curr.revenue) || 0), 0)
  const total7dOrders = salesTrend.reduce((acc: number, curr: any) => acc + (Number(curr.orders) || 0), 0)
  const avg7dDailyRevenue = salesTrend.length > 0 ? total7dRevenue / salesTrend.length : 0
  const overall7dAOV = total7dOrders > 0 ? total7dRevenue / total7dOrders : 0
  const peakDay = salesTrend.length > 0
    ? salesTrend.reduce((max: any, curr: any) => (Number(curr.revenue) > Number(max?.revenue || 0) ? curr : max), salesTrend[0])
    : null

  // CSV Export for 7-Day Trend
  const exportRevenueCSV = () => {
    if (!salesTrend || salesTrend.length === 0) return
    const headers = ['Date', 'Day', 'Orders Count', 'Gross Revenue (INR)', 'Average Order Value (INR)']
    const rows = salesTrend.map((d: any) => {
      const rev = Number(d.revenue) || 0
      const ord = Number(d.orders) || 0
      const aov = ord > 0 ? (rev / ord).toFixed(2) : '0.00'
      const dateParts = d.date ? d.date.split(',') : ['', '']
      return [
        `"${d.date}"`,
        `"${dateParts[0] || ''}"`,
        ord,
        rev.toFixed(2),
        aov,
      ]
    })
    const filename = `supermarket_revenue_trend_7days_${new Date().toISOString().slice(0, 10)}.csv`
    downloadCSV(filename, headers, rows)
  }

  return (
    <div className="space-y-6">
      {/* Clean Stripe/Linear-style Dashboard Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[28px] font-semibold text-[#0F172A] tracking-tight leading-tight">
              {greeting}, Admin
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
              </span>
              Live Operations
            </span>
          </div>
          <p className="text-sm text-[#64748B]">
            Real-time overview of orders, revenue, and stock health.
            {lastRefreshedAt && (
              <span className="ml-2 text-xs text-[#94A3B8] tabular-nums">
                Last updated {lastRefreshedAt}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date-range segmented control (presentation-only) */}
          <div className="inline-flex items-center p-0.5 rounded-[10px] bg-white border border-[#E6EAF0]" role="group" aria-label="Date range">
            {(['Today', '7D', '30D', 'Custom'] as const).map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setRangeLabel(label)}
                className={`px-2.5 h-8 rounded-[8px] text-xs font-medium transition ${
                  rangeLabel === label
                    ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-white hover:bg-[#F8FAFC] text-[#334155] border border-[#E6EAF0] text-xs font-medium transition disabled:opacity-50"
            title="Refresh live metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#059669]' : 'text-[#64748B]'}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <Link
            href="/admin/catalog"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-white hover:bg-[#F8FAFC] text-[#334155] border border-[#E6EAF0] text-xs font-medium transition"
          >
            <Package className="w-3.5 h-3.5 text-[#64748B]" />
            <span>Product Catalog</span>
          </Link>

          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-[10px] bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Orders</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-semibold tabular-nums">
              {overview.pending_orders || 0}
            </span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid (6 -> 3 -> 2 -> 1) with 7-Tone IconChips, Top Accent & Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total GMV — Emerald */}
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-3">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#10B981]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">Total GMV</span>
            <IconChip icon={DollarSign} tone="emerald" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#0F172A] tracking-tight tabular-nums leading-tight">
              {formatINR(overview.gmv || 0)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#047857] bg-[#ECFDF5] px-1.5 py-0.5 rounded-full">
                ▲ Lifetime
              </span>
              <svg viewBox="0 0 60 18" className="w-12 h-4 text-[#10B981]" fill="none" aria-hidden="true">
                <path d="M2 15 L14 12 L26 13 L38 7 L50 8 L58 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Today's Sales — Blue */}
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-3">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#3B82F6]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">Today&apos;s Sales</span>
            <IconChip icon={TrendingUp} tone="blue" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#0F172A] tracking-tight tabular-nums leading-tight">
              {formatINR(overview.today_sales || 0)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B] tabular-nums">
                <strong className="font-semibold text-[#0F172A]">{overview.today_orders || 0}</strong> today
              </span>
              <svg viewBox="0 0 60 18" className="w-12 h-4 text-[#3B82F6]" fill="none" aria-hidden="true">
                <path d="M2 14 L15 11 L28 14 L42 6 L58 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Orders — Violet */}
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-3">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#8B5CF6]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">Total Orders</span>
            <IconChip icon={ShoppingBag} tone="violet" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#0F172A] tracking-tight tabular-nums leading-tight">
              {overview.total_orders || 0}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B] tabular-nums">
                <strong className="font-semibold text-[#7C3AED]">{overview.delivered_orders || 0}</strong> done
              </span>
              <svg viewBox="0 0 60 18" className="w-12 h-4 text-[#8B5CF6]" fill="none" aria-hidden="true">
                <path d="M2 13 L16 9 L30 11 L44 5 L58 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Average Order — Teal */}
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-3">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#06B6D4]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">Average Order</span>
            <IconChip icon={Activity} tone="teal" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#0F172A] tracking-tight tabular-nums leading-tight">
              {formatINR(overview.aov || 0)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B]">Ticket size</span>
              <svg viewBox="0 0 60 18" className="w-12 h-4 text-[#06B6D4]" fill="none" aria-hidden="true">
                <path d="M2 10 L18 12 L32 6 L46 9 L58 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Low Stock Alert — Amber */}
        <div className="group relative overflow-hidden rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] p-4 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(180,83,9,0.08)]">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#F59E0B]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#92400E]">Low Stock</span>
            <IconChip icon={AlertTriangle} tone="amber" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#92400E] tracking-tight tabular-nums leading-tight">
              {overview.low_stock_count || 0} <span className="text-sm font-medium">items</span>
            </div>
            <Link
              href="/admin/inventory"
              className="mt-2 text-[11px] font-semibold text-[#B45309] hover:text-[#78350F] inline-flex items-center gap-0.5"
            >
              <span>Replenish now</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Customers — Teal/Cyan */}
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-3">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#0891B2]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">Customers</span>
            <IconChip icon={Users} tone="teal" size="sm" />
          </div>
          <div>
            <div className="text-[22px] font-semibold text-[#0F172A] tracking-tight tabular-nums leading-tight">
              {overview.total_customers || 0}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B]">Active profiles</span>
              <svg viewBox="0 0 60 18" className="w-12 h-4 text-[#0891B2]" fill="none" aria-hidden="true">
                <path d="M2 15 L15 13 L29 10 L44 8 L58 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Trend Chart & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Revenue Trend */}
        <div className="lg:col-span-8 admin-card p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E6EAF0]">
            <div>
              <h3 className="text-[16px] font-semibold text-[#0F172A] flex items-center gap-2">
                <BarChart3 className="w-[18px] h-[18px] text-[#059669]" strokeWidth={1.75} />
                <span>Revenue Trend</span>
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Last 7 days gross revenue &amp; order volume
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-xs font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1.5 rounded-[10px] tabular-nums">
                7d: {formatINR(total7dRevenue)}
              </div>
              <button
                onClick={() => setShowRevenueModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-white hover:bg-[#F8FAFC] text-[#334155] border border-[#E6EAF0] text-xs font-medium transition whitespace-nowrap"
                title="Open detailed analytics breakdown modal"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#64748B]" />
                <span>Deep Dive</span>
              </button>
            </div>
          </div>

          {/* Chart Area with clean zero-value empty state */}
          {total7dRevenue === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center px-6">
              <div className="w-11 h-11 rounded-2xl bg-[#F1F5F9] text-[#94A3B8] flex items-center justify-center mb-3">
                <BarChart3 className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">No sales recorded in the last 7 days</p>
              <p className="text-xs text-[#64748B] mt-1 max-w-xs">
                Once orders are placed, daily revenue bars and order comparisons will appear here.
              </p>
            </div>
          ) : (
            <div
              onClick={() => setShowRevenueModal(true)}
              className="relative h-60 flex items-end justify-between gap-3 pt-10 pb-1 px-2 cursor-pointer rounded-xl hover:bg-[#F8FAFC]/60 transition"
              title="Click to expand detailed breakdown"
            >
              {/* Subtle horizontal gridlines */}
              <div className="pointer-events-none absolute inset-x-2 top-10 bottom-7 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="w-full border-t border-dashed border-[#E6EAF0]" />
                ))}
              </div>

              {salesTrend.map((d: any, idx: number) => {
                const rev = Number(d.revenue) || 0
                const heightPercent = rev === 0 ? 0 : Math.max(6, Math.round((rev / maxRevenue) * 100))
                const isPeak = peakDay && peakDay.date === d.date && rev > 0
                return (
                  <div key={idx} className="relative z-10 flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                    <div className="text-[10px] font-medium text-[#64748B] group-hover/bar:text-[#047857] tabular-nums transition">
                      {rev > 0 ? formatINR(rev) : '—'}
                    </div>
                    <div className="w-full h-full max-h-[160px] flex items-end justify-center">
                      <div
                        className={`w-full max-w-[44px] rounded-t-[8px] transition-all duration-300 relative ${
                          isPeak
                            ? 'bg-gradient-to-t from-[#059669] to-[#10B981]'
                            : 'bg-gradient-to-t from-[#10B981]/75 to-[#34D399]/90 group-hover/bar:from-[#059669] group-hover/bar:to-[#10B981]'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      >
                        <div className="opacity-0 group-hover/bar:opacity-100 absolute -top-9 left-1/2 -translate-x-1/2 bg-[#0F172A] text-white text-[10px] px-2.5 py-1 rounded-lg shadow-lg whitespace-nowrap pointer-events-none transition-opacity z-20 font-medium tabular-nums">
                          {d.orders} orders • {formatINR(rev)}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-[#64748B] font-medium group-hover/bar:text-[#0F172A] transition">
                      {d.date.split(',')[0]}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#E6EAF0] text-xs text-[#64748B]">
            <span>Click chart or Deep Dive for day-by-day telemetry</span>
            <span className="tabular-nums">
              Avg: <strong className="text-[#0F172A] font-semibold">{formatINR(avg7dDailyRevenue)}</strong> / day
            </span>
          </div>
        </div>

        {/* Category Sales Share (Ranked List) */}
        <div className="lg:col-span-4 admin-card p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6EAF0]">
            <div>
              <h3 className="text-[16px] font-semibold text-[#0F172A]">Category Sales Share</h3>
              <p className="text-xs text-[#64748B] mt-0.5">Ranked aisle turnover</p>
            </div>
            <Link
              href="/admin/masters"
              className="text-xs font-medium text-[#059669] hover:text-[#047857]"
            >
              Manage →
            </Link>
          </div>

          <div className="space-y-4 pt-4 flex-1">
            {categorySales.length === 0 ? (
              <p className="text-xs text-[#64748B] py-8 text-center">No category sales data yet.</p>
            ) : (
              categorySales.map((cat: any, idx: number) => {
                const amount = Number(cat.amount) || 0
                const percentage = overview.gmv > 0 ? Math.min(100, Math.round((amount / overview.gmv) * 100)) : 0
                const dotColors = ['bg-[#059669]', 'bg-[#10B981]', 'bg-[#34D399]', 'bg-[#2563EB]', 'bg-[#F59E0B]']
                const barColors = ['bg-[#059669]', 'bg-[#10B981]', 'bg-[#34D399]', 'bg-[#3B82F6]', 'bg-[#F59E0B]']

                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs gap-2">
                      <span className="flex items-center gap-2 font-medium text-[#334155] truncate">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColors[idx % dotColors.length]}`} />
                        <span className="truncate">{cat.category}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[11px] text-[#64748B]">{percentage}%</span>
                        <span className="font-semibold text-[#0F172A]">{formatINR(amount)}</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColors[idx % barColors.length]}`}
                        style={{ width: `${amount > 0 ? Math.max(4, percentage) : 0}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Fast-Moving Supermarket Products Table */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-700/70 p-6 space-y-4 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="font-black text-sm text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>Fast-Moving Supermarket SKUs</span>
            </h3>
            <p className="text-[11px] text-slate-400">Ranked by actual dispatch velocity</p>
          </div>
          <Link
            href="/admin/catalog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-950/40 border border-emerald-800/40 px-3 py-1.5 rounded-xl transition"
          >
            <span>Manage All Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5">Product Details</th>
                <th className="py-2.5 text-center">Dispatched Qty</th>
                <th className="py-2.5 text-right">Revenue Contributed</th>
                <th className="py-2.5 text-right px-3">Velocity Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {topProducts.map((p: any, idx: number) => {
                const rankBadges = [
                  'bg-amber-500/20 text-amber-300 border-amber-500/40',
                  'bg-slate-300/20 text-slate-200 border-slate-400/40',
                  'bg-amber-700/20 text-amber-500 border-amber-700/40',
                ]
                const badgeStyle = rankBadges[idx] || 'bg-slate-800 text-slate-400 border-slate-700'
                return (
                  <tr key={idx} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-black border ${badgeStyle}`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 font-semibold text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 font-mono text-[10px] shrink-0">
                          📦
                        </div>
                        <div>
                          <div className="font-bold text-white hover:text-emerald-400 transition">{p.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">High-Velocity Grocery</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center font-mono font-black text-emerald-400 text-sm">
                      {p.quantity} units
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-white">
                      {formatINR(p.revenue)}
                    </td>
                    <td className="py-3 text-right px-3">
                      <span className="inline-flex items-center gap-1.5 bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] text-[11px] font-semibold px-2.5 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                        <span>Fast Mover</span>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* REVENUE TREND (LAST 7 DAYS) MODAL                                   */}
      {/* ==================================================================== */}
      {showRevenueModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-4xl shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg font-black text-white">
                    7-Day Revenue & Sales Telemetry
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Full auditing breakdown of retail sales receipts, volume spikes, and average basket sizes.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportRevenueCSV}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold transition active:scale-95 shadow-sm"
                  title="Download revenue and sales metrics in CSV / Excel format"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export (CSV / Excel)</span>
                </button>
                <button
                  onClick={() => setShowRevenueModal(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal 4 Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-3.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">7-Day Gross Revenue</div>
                <div className="text-xl font-black text-emerald-400 font-mono">
                  {formatINR(total7dRevenue)}
                </div>
                <div className="text-[10px] text-slate-400">
                  Total settled retail receipts
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-3.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">7-Day Orders</div>
                <div className="text-xl font-black text-white font-mono">
                  {total7dOrders}
                </div>
                <div className="text-[10px] text-slate-400">
                  ~{(total7dOrders / Math.max(1, salesTrend.length)).toFixed(1)} orders / day
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-3.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Average Order Value</div>
                <div className="text-xl font-black text-white font-mono">
                  {formatINR(overall7dAOV)}
                </div>
                <div className="text-[10px] text-slate-400">
                  Across 7-day period
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-3.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Peak Performance Day</div>
                <div className="text-xl font-black text-amber-400 font-mono">
                  {peakDay ? formatINR(peakDay.revenue) : '₹0'}
                </div>
                <div className="text-[10px] text-amber-300 font-semibold truncate">
                  {peakDay?.date || 'N/A'}
                </div>
              </div>
            </div>

            {/* Detailed Day-by-Day Telemetry Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center justify-between">
                <span>Daily Sales Ledger</span>
                <span className="text-slate-400 font-normal">7 Observations</span>
              </h4>

              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/40">
                <table className="w-full text-xs text-left text-slate-300">
                  <thead className="bg-slate-800/70 text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Date / Day</th>
                      <th className="py-2.5 text-center">Orders</th>
                      <th className="py-2.5 text-right">Daily Revenue</th>
                      <th className="py-2.5 text-right">Estimated AOV</th>
                      <th className="py-2.5 px-4 text-center">% Share of 7d</th>
                      <th className="py-2.5 px-4 text-right">Signal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {salesTrend.map((d: any, idx: number) => {
                      const rev = Number(d.revenue) || 0
                      const ord = Number(d.orders) || 0
                      const dayAov = ord > 0 ? rev / ord : 0
                      const pct = total7dRevenue > 0 ? ((rev / total7dRevenue) * 100).toFixed(1) : '0.0'
                      const isPeak = peakDay && peakDay.date === d.date

                      return (
                        <tr key={idx} className={`hover:bg-slate-800/50 transition ${isPeak ? 'bg-amber-500/5' : ''}`}>
                          <td className="py-3 px-4 font-sans font-bold text-white flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{d.date}</span>
                          </td>
                          <td className="py-3 text-center font-bold text-slate-200">
                            {ord}
                          </td>
                          <td className="py-3 text-right font-black text-emerald-400">
                            {formatINR(rev)}
                          </td>
                          <td className="py-3 text-right text-slate-300">
                            {formatINR(dayAov)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2 justify-center">
                              <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isPeak ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                  style={{ width: `${Math.min(100, Number(pct) * 3)}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 w-10 text-right">{pct}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-sans">
                            {isPeak ? (
                              <span className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                <span>🏆 Peak Day</span>
                              </span>
                            ) : rev >= avg7dDailyRevenue ? (
                              <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                <span>📈 Above Avg</span>
                              </span>
                            ) : (
                              <span className="bg-slate-800 border border-slate-700 text-slate-400 text-[10px] font-medium px-2 py-0.5 rounded-md">
                                Steady
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Data formatted according to standard ISO supermarket accounting standards</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setShowRevenueModal(false)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition"
                >
                  Close Modal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
