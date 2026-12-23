'use client'

import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Order } from '@/lib/types'
import { formatINR, formatDate, downloadCSV } from '@/lib/utils'
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Package,
  Truck,
  FileText,
  UserCheck,
  X,
  Filter,
  Download
} from 'lucide-react'

const STATUS_TABS = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'PLACED', label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
]

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [executives, setExecutives] = useState<any[]>([])
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)

  // Driver Assignment Modal
  const [assigningOrder, setAssigningOrder] = useState<Order | null>(null)
  const [selectedDriverId, setSelectedDriverId] = useState<string>('')
  const [isAssigning, setIsAssigning] = useState(false)

  const loadOrders = async () => {
    setIsLoading(true)
    try {
      const params: Record<string, any> = {}
      if (selectedStatus !== 'ALL') params['status'] = selectedStatus
      if (searchQuery) params['search'] = searchQuery

      const [ords, execs] = await Promise.all([
        api.get<any>('/orders/orders/', { params }),
        api.get<any>('/delivery/executives/'),
      ])
      setOrders(ords.results || ords || [])
      setExecutives(execs.results || execs || [])
      if (execs.length > 0) setSelectedDriverId(execs[0].id)
    } catch (err) {
      console.error("Failed to load admin orders:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [selectedStatus, searchQuery])

  const handleUpdateStatus = async (orderNumber: string, newStatus: string) => {
    try {
      await api.post(`/orders/orders/${orderNumber}/update_status/`, {
        status: newStatus,
        notes: `Updated to ${newStatus} by store admin`,
      })
      loadOrders()
    } catch (err: any) {
      alert(err.message || 'Failed to update order status')
    }
  }

  const handleAssignDriver = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assigningOrder || !selectedDriverId) return
    setIsAssigning(true)
    try {
      await api.post(`/orders/orders/${assigningOrder.order_number}/assign_driver/`, {
        driver_id: selectedDriverId,
      })
      setAssigningOrder(null)
      loadOrders()
      alert("Driver assigned successfully!")
    } catch (err: any) {
      alert(err.message || 'Driver assignment failed')
    } finally {
      setIsAssigning(false)
    }
  }

  const handleExportOrders = () => {
    if (orders.length === 0) return
    const headers = [
      'Order Number',
      'Date & Time',
      'Customer Name',
      'Customer Phone',
      'Status',
      'Payment Method',
      'Payment Status',
      'Subtotal (INR)',
      'Delivery Fee (INR)',
      'Discount (INR)',
      'Total Amount (INR)',
      'Delivery Address',
      'Delivery Slot',
      'Items Count'
    ]
    const rows = orders.map(o => [
      o.order_number,
      formatDate(o.created_at),
      o.customer_name || 'Store Customer',
      o.customer_phone || '',
      o.status,
      o.payment_method,
      o.payment_status,
      o.subtotal,
      o.delivery_fee,
      o.discount_amount,
      o.total_amount,
      o.shipping_address ? `${o.shipping_address.house_flat_no || ''} ${o.shipping_address.apartment_road || ''}, ${o.shipping_address.city || ''} ${o.shipping_address.pincode || ''}`.trim() : 'Store Counter Pickup',
      o.delivery_slot?.name || o.slot_name || 'Express 30-Min',
      o.item_count || o.items?.length || 0
    ])
    const dateTag = new Date().toISOString().slice(0, 10)
    downloadCSV(`kovaifresh_orders_ledger_${dateTag}.csv`, headers, rows)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">
            Order Fulfillment & Dispatch
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Pack groceries, dispatch drivers, and monitor delivery timelines
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Export Orders CSV / Excel */}
          <button
            onClick={handleExportOrders}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold transition active:scale-95 shadow-sm whitespace-nowrap"
            title="Download orders fulfillment ledger in CSV / Excel format"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Orders (CSV / Excel)</span>
          </button>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Search order #, customer, phone..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800 text-xs font-semibold">
        {STATUS_TABS.map((tab) => {
          const isActive = selectedStatus === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setSelectedStatus(tab.key)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                isActive
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Orders Table */}
      <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Slot / Date</th>
                <th className="p-4">Items</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">Loading orders...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">No orders found matching criteria.</td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-700/20">
                    <td className="p-4 font-mono font-bold text-white">
                      <a href={`/orders/${o.order_number}`} target="_blank" className="hover:text-emerald-400 underline decoration-dotted">
                        #{o.order_number}
                      </a>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-white">{o.customer_name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{o.customer_phone}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium">{o.slot_name || 'Standard Slot'}</div>
                      <div className="text-[10px] text-slate-400">{o.delivery_date}</div>
                    </td>
                    <td className="p-4 font-semibold">{o.item_count || 1} Items</td>
                    <td className="p-4 font-mono font-bold text-emerald-400">{formatINR(o.total_amount)}</td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block w-fit ${
                          (o as any).payment_status === 'PAID'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}>
                          {(o as any).payment_status || 'PENDING'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {(o as any).payment_method?.startsWith('RAZORPAY_') ? 'Razorpay' : (o as any).payment_method || 'COD'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        o.status === 'DELIVERED'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : o.status === 'CANCELLED'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {o.status === 'PLACED' && (
                          <button
                            onClick={() => handleUpdateStatus(o.order_number, 'CONFIRMED')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1 rounded-lg text-[11px]"
                          >
                            Confirm
                          </button>
                        )}
                        {o.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleUpdateStatus(o.order_number, 'PACKED')}
                            className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-2.5 py-1 rounded-lg text-[11px]"
                          >
                            Pack Items
                          </button>
                        )}
                        {(o.status === 'PACKED' || o.status === 'CONFIRMED') && (
                          <button
                            onClick={() => setAssigningOrder(o)}
                            className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1"
                          >
                            <Truck className="w-3 h-3" />
                            <span>Assign Driver</span>
                          </button>
                        )}
                        {o.status === 'ASSIGNED' && (
                          <button
                            onClick={() => handleUpdateStatus(o.order_number, 'OUT_FOR_DELIVERY')}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-2.5 py-1 rounded-lg text-[11px]"
                          >
                            Dispatch
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Driver Assignment Modal */}
      {assigningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-white">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base">Assign Delivery Driver</h3>
              <button onClick={() => setAssigningOrder(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Assign Order <strong className="text-white font-mono">#{assigningOrder.order_number}</strong> to an active delivery partner:
            </p>

            <form onSubmit={handleAssignDriver} className="space-y-4">
              <div className="space-y-2">
                {executives.map((driver) => (
                  <label
                    key={driver.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                      selectedDriverId === driver.id
                        ? 'border-emerald-500 bg-emerald-950/30'
                        : 'border-slate-700 hover:border-slate-600 bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="driver"
                        checked={selectedDriverId === driver.id}
                        onChange={() => setSelectedDriverId(driver.id)}
                        className="text-emerald-500 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-white">{driver.name}</div>
                        <div className="text-[10px] text-slate-400">{driver.vehicle_type} ({driver.vehicle_number})</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded">
                      ★ {driver.rating}
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssigningOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAssigning || !selectedDriverId}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {isAssigning ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
