'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { formatINR, downloadCSV } from '@/lib/utils'
import { IconChip } from '@/components/admin/IconChip'
import {
  Users,
  MapPin,
  Home,
  Briefcase,
  Phone,
  Mail,
  ShoppingBag,
  DollarSign,
  Download,
  Search,
  ExternalLink,
  ChevronRight,
  Calendar,
  Sparkles,
  RefreshCw,
  Send,
  Eye,
  X,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react'

interface Address {
  id: string
  type: string
  is_default: boolean
  recipient_name: string
  phone: string
  house_flat_no: string
  apartment_road: string
  landmark: string
  city: string
  state: string
  pincode: string
  formatted_address: string
  created_at: string
}

interface Customer {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  phone: string
  wallet_balance: string
  loyalty_points: number
  primary_address: Address | null
  formatted_address: string
  order_count: number
  total_spent: number
  last_order_date: string | null
  addresses: Address[]
  created_at: string
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterTab, setFilterTab] = useState<'ALL' | 'WITH_ADDRESS' | 'REPEAT' | 'HIGH_SPEND'>('ALL')
  const [selectedCustomerAddresses, setSelectedCustomerAddresses] = useState<Customer | null>(null)

  const loadCustomers = async () => {
    setIsLoading(true)
    try {
      const res: any = await api.get('/customers/profiles/')
      const list = res.results || res || []
      setCustomers(list)
    } catch (err: any) {
      console.error('Failed to load customers:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const exportCSV = () => {
    if (customers.length === 0) return

    const headers = [
      'Customer Name',
      'Phone Number',
      'Email',
      'Wallet Balance (INR)',
      'Loyalty Points',
      'Address Type',
      'Recipient Name',
      'House / Flat No',
      'Apartment / Road',
      'Landmark',
      'City',
      'State',
      'Pincode',
      'Total Orders Placed',
      'Lifetime Spend (INR)',
      'Last Order Date'
    ]

    const rows = customers.map(c => {
      const addr = c.primary_address
      return [
        c.full_name,
        c.phone || '',
        c.email,
        c.wallet_balance || '0.00',
        c.loyalty_points || 0,
        addr ? addr.type : 'N/A',
        addr ? addr.recipient_name : c.full_name,
        addr ? addr.house_flat_no : '',
        addr ? addr.apartment_road : '',
        addr ? addr.landmark : '',
        addr ? addr.city : '',
        addr ? addr.state : '',
        addr ? addr.pincode : '',
        c.order_count || 0,
        (c.total_spent || 0).toFixed(2),
        c.last_order_date || 'None'
      ]
    })

    const filename = `kovaifresh_customers_with_primary_addresses_${new Date().toISOString().slice(0, 10)}.csv`
    downloadCSV(filename, headers, rows)
  }

  const openWhatsApp = (customer: Customer) => {
    const rawPhone = customer.phone || (customer.primary_address ? customer.primary_address.phone : '')
    const digits = rawPhone.replace(/\D/g, '')
    const intlPhone = digits.length === 10 ? `91${digits}` : digits
    if (!intlPhone) return

    const text = encodeURIComponent(`Vanakkam ${customer.full_name}! Kovai Fresh Supermarket Customer Support here. How may we assist with your grocery orders?`)
    window.open(`https://wa.me/${intlPhone}?text=${text}`, '_blank')
  }

  const filtered = customers.filter(c => {
    const addr = c.primary_address
    const query = search.toLowerCase()
    const matchSearch =
      c.full_name.toLowerCase().includes(query) ||
      c.email.toLowerCase().includes(query) ||
      (c.phone && c.phone.includes(query)) ||
      (addr && (
        addr.city.toLowerCase().includes(query) ||
        addr.pincode.includes(query) ||
        addr.house_flat_no.toLowerCase().includes(query) ||
        addr.apartment_road.toLowerCase().includes(query) ||
        addr.landmark.toLowerCase().includes(query)
      ))
    if (!matchSearch) return false

    if (filterTab === 'WITH_ADDRESS') return Boolean(c.primary_address)
    if (filterTab === 'REPEAT') return (c.order_count || 0) >= 2
    if (filterTab === 'HIGH_SPEND') return (c.total_spent || 0) >= 1000
    return true
  })

  // Summary Metrics
  const totalCustomers = customers.length
  const withAddressCount = customers.filter(c => Boolean(c.primary_address)).length
  const totalCustomerOrders = customers.reduce((sum, c) => sum + (c.order_count || 0), 0)
  const totalCustomerSpend = customers.reduce((sum, c) => sum + (c.total_spent || 0), 0)

  return (
    <div className="space-y-8 max-w-7xl mx-auto relative pb-16">
      {/* Ambient Lighting */}
      <div className="pointer-events-none absolute -top-12 -left-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute top-64 -right-12 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />

      {/* Clean Light Header */}
      <div className="admin-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3 text-[#7C3AED]" />
              Customer Relationship &amp; Address Ledger
            </span>
            <h1 className="text-[26px] font-semibold text-[#0F172A] tracking-tight flex items-center gap-3">
              <IconChip icon={Users} tone="violet" size="lg" />
              <span>Customer Directory &amp; Primary Addresses</span>
            </h1>
            <p className="text-sm text-[#64748B] max-w-2xl leading-relaxed">
              Comprehensive registry of customer profiles, primary delivery addresses, contact numbers, order frequency, and lifetime value.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] bg-white hover:bg-[#F8FAFC] text-[#334155] border border-[#E6EAF0] text-xs font-medium transition"
              title="Download customer list with full delivery addresses in CSV / Excel format"
            >
              <Download className="w-3.5 h-3.5 text-[#059669]" />
              <span>Export Customers (CSV / Excel)</span>
            </button>
            <button
              onClick={loadCustomers}
              disabled={isLoading}
              className="h-9 w-9 inline-flex items-center justify-center rounded-[10px] bg-white hover:bg-[#F8FAFC] text-[#475569] border border-[#E6EAF0] transition"
              title="Refresh customer data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#059669]' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 space-y-2">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#8B5CF6]" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Registered Shoppers</span>
            <IconChip icon={Users} tone="violet" size="sm" />
          </div>
          <div className="text-2xl font-semibold text-[#0F172A] tabular-nums">{totalCustomers}</div>
          <div className="text-[11px] text-[#64748B]">Total active profiles</div>
        </div>

        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 space-y-2">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#06B6D4]" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">With Primary Address</span>
            <IconChip icon={MapPin} tone="teal" size="sm" />
          </div>
          <div className="text-2xl font-semibold text-[#0E7490] tabular-nums">{withAddressCount}</div>
          <div className="text-[11px] text-[#64748B]">Ready for express dispatch</div>
        </div>

        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 space-y-2">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#F59E0B]" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Total Customer Orders</span>
            <IconChip icon={ShoppingBag} tone="amber" size="sm" />
          </div>
          <div className="text-2xl font-semibold text-[#0F172A] tabular-nums">{totalCustomerOrders}</div>
          <div className="text-[11px] text-[#64748B]">Dispatched orders</div>
        </div>

        <div className="group admin-card admin-card-interactive relative overflow-hidden p-4 space-y-2">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-[#10B981]" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Customer GMV</span>
            <IconChip icon={DollarSign} tone="emerald" size="sm" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">{formatINR(totalCustomerSpend)}</div>
          <div className="text-[10px] text-slate-400">Cumulative revenue</div>
        </div>
      </div>

      {/* Main Customer List Table & Address Cards */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-700/70 p-6 space-y-5 shadow-xl backdrop-blur-sm">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>Customer Directory & Primary Delivery Addresses</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Showing {filtered.length} customer accounts with full delivery coordinates
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <input
                type="text"
                placeholder="Search name, phone, city, pincode..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <div className="flex rounded-xl bg-slate-800 p-1 border border-slate-700 text-[11px] font-bold">
              <button
                onClick={() => setFilterTab('ALL')}
                className={`px-3 py-1 rounded-lg transition ${
                  filterTab === 'ALL' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterTab('WITH_ADDRESS')}
                className={`px-3 py-1 rounded-lg transition ${
                  filterTab === 'WITH_ADDRESS' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Has Address
              </button>
              <button
                onClick={() => setFilterTab('REPEAT')}
                className={`px-3 py-1 rounded-lg transition ${
                  filterTab === 'REPEAT' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Repeat (2+)
              </button>
              <button
                onClick={() => setFilterTab('HIGH_SPEND')}
                className={`px-3 py-1 rounded-lg transition ${
                  filterTab === 'HIGH_SPEND' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                VIP (₹1k+)
              </button>
            </div>
          </div>
        </div>

        {/* Customer Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Contact Details</th>
                <th className="py-3 px-3 min-w-[320px]">Primary Delivery Address</th>
                <th className="py-3 px-3 text-center">Orders</th>
                <th className="py-3 px-3 text-right">Lifetime Spend</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map(customer => {
                const addr = customer.primary_address
                const hasAddress = Boolean(addr)
                const addressCount = customer.addresses ? customer.addresses.length : 0

                return (
                  <tr key={customer.id} className="hover:bg-slate-800/40 transition">
                    {/* Customer Name & Avatar */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-sm shrink-0">
                          {customer.full_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{customer.full_name}</span>
                            {customer.order_count >= 3 && (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-bold px-1.5 py-0.2 rounded">
                                VIP
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Member since {new Date(customer.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact (Phone & Email) */}
                    <td className="py-3 px-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono text-slate-200">
                          <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>+91 {customer.phone ? customer.phone.slice(-10) : (addr?.phone ? addr.phone.slice(-10) : 'N/A')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 truncate max-w-[180px]">
                          <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>{customer.email}</span>
                        </div>
                      </div>
                    </td>

                    {/* Primary Delivery Address */}
                    <td className="py-3 px-3">
                      {hasAddress && addr ? (
                        <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                              {addr.type === 'WORK' ? <Briefcase className="w-2.5 h-2.5" /> : <Home className="w-2.5 h-2.5" />}
                              <span>{addr.type}</span>
                            </span>

                            {addressCount > 1 && (
                              <button
                                onClick={() => setSelectedCustomerAddresses(customer)}
                                className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-0.5"
                              >
                                <span>+{addressCount - 1} more saved</span>
                                <ChevronRight className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>

                          <div className="font-semibold text-white text-xs leading-snug">
                            {addr.house_flat_no}, {addr.apartment_road}
                          </div>

                          {addr.landmark && (
                            <div className="text-[10px] text-amber-400/90 flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5 shrink-0" />
                              <span>{addr.landmark.toLowerCase().startsWith('near') ? addr.landmark : `Near ${addr.landmark}`}</span>
                            </div>
                          )}

                          <div className="text-[10px] text-slate-400 font-mono">
                            {addr.city}, {addr.state} - <strong className="text-white">{addr.pincode}</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-2xl bg-slate-800/30 border border-dashed border-slate-700 text-center text-[11px] text-slate-500">
                          No delivery address saved yet
                        </div>
                      )}
                    </td>

                    {/* Order Count */}
                    <td className="py-3 px-3 text-center font-mono font-bold text-white">
                      {customer.order_count}
                    </td>

                    {/* Lifetime Spend */}
                    <td className="py-3 px-3 text-right">
                      <div className="font-mono font-black text-emerald-400 text-sm">
                        {formatINR(customer.total_spent)}
                      </div>
                      {customer.last_order_date && (
                        <div className="text-[9px] text-slate-400 font-mono">
                          Last: {customer.last_order_date.split(' ')[0]}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openWhatsApp(customer)}
                          className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition active:scale-95 shadow-sm shadow-emerald-600/20"
                          title="Open WhatsApp chat with this customer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>

                        {addressCount > 1 && (
                          <button
                            onClick={() => setSelectedCustomerAddresses(customer)}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                            title="View all saved addresses"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View All Saved Delivery Addresses for Selected Customer */}
      {selectedCustomerAddresses && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-xl shadow-2xl space-y-5 my-8 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>All Saved Delivery Addresses</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Customer: <strong className="text-white">{selectedCustomerAddresses.full_name}</strong> ({selectedCustomerAddresses.phone})
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomerAddresses(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {selectedCustomerAddresses.addresses.map((addr, idx) => (
                <div
                  key={addr.id || idx}
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    addr.is_default
                      ? 'bg-emerald-950/40 border-emerald-500/40'
                      : 'bg-slate-800/60 border-slate-700/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-800 text-emerald-400 text-[10px] font-bold uppercase border border-slate-700">
                      {addr.type === 'WORK' ? <Briefcase className="w-3 h-3" /> : <Home className="w-3 h-3" />}
                      <span>{addr.type}</span>
                    </span>

                    {addr.is_default && (
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                        ⭐ Default Primary Address
                      </span>
                    )}
                  </div>

                  <div className="font-bold text-white text-xs">
                    {addr.recipient_name} • <span className="font-mono text-slate-300">+91 {addr.phone}</span>
                  </div>

                  <div className="text-xs text-slate-200">
                    {addr.house_flat_no}, {addr.apartment_road}
                  </div>

                  {addr.landmark && (
                    <div className="text-[11px] text-amber-300/90 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{addr.landmark.toLowerCase().startsWith('near') ? addr.landmark : `Near ${addr.landmark}`}</span>
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400 font-mono">
                    {addr.city}, {addr.state} - <strong className="text-white">{addr.pincode}</strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedCustomerAddresses(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
