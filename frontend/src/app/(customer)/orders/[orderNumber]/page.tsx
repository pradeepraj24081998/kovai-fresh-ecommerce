'use client'

import React, { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { Order } from '@/lib/types'
import { formatINR, formatDate } from '@/lib/utils'
import {
  CheckCircle2,
  Clock,
  Truck,
  Phone,
  FileText,
  Printer,
  ShoppingBag,
  HelpCircle,
  MapPin,
  Calendar,
  AlertCircle,
  KeyRound,
  ShieldCheck
} from 'lucide-react'

const ORDER_STEPS = [
  { key: 'PLACED', label: 'Order Placed', desc: 'Received by store' },
  { key: 'CONFIRMED', label: 'Confirmed', desc: 'Order confirmed' },
  { key: 'PACKED', label: 'Packed & Ready', desc: 'Items bagged with care' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Partner on the way' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Enjoy your fresh items!' },
]

export default function OrderTrackingPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const resolvedParams = use(params)
  const orderNumber = resolvedParams.orderNumber

  const [order, setOrder] = useState<Order | null>(null)
  const [invoiceData, setInvoiceData] = useState<any>(null)
  const [showInvoice, setShowInvoice] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const loadOrder = async () => {
    try {
      const data = await api.get<Order>(`/orders/orders/${orderNumber}/`)
      setOrder(data)
    } catch (err) {
      console.error("Failed to load order:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadOrder()
    // Poll every 10 seconds if order is active
    const interval = setInterval(() => {
      if (order && !['DELIVERED', 'CANCELLED'].includes(order.status)) {
        loadOrder()
      }
    }, 10000)
    return () => clearInterval(interval)
  }, [orderNumber])

  const handleOpenInvoice = async () => {
    try {
      const inv = await api.get<any>(`/orders/orders/${orderNumber}/invoice/`)
      setInvoiceData(inv)
      setShowInvoice(true)
    } catch (err: any) {
      alert("Failed to load invoice: " + err.message)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        Loading live tracking for #{orderNumber}...
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Order Not Found</h2>
        <p className="text-xs text-slate-500 mt-1">We couldn&apos;t find details for #{orderNumber}.</p>
        <Link href="/" className="mt-4 inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl">
          Back to Home
        </Link>
      </div>
    )
  }

  const getStepIndex = (status: string) => {
    const map: Record<string, number> = {
      'PLACED': 0,
      'PAYMENT_PENDING': 0,
      'CONFIRMED': 1,
      'PROCESSING': 1,
      'PICKING': 2,
      'PACKED': 2,
      'READY_FOR_DELIVERY': 2,
      'ASSIGNED': 3,
      'OUT_FOR_DELIVERY': 3,
      'DELIVERED': 4,
    }
    return map[status] ?? 0
  }

  const currentStepIdx = getStepIndex(order.status)
  const isDelivered = order.status === 'DELIVERED'
  const isCancelled = order.status === 'CANCELLED'

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Top Card */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">
                Order #{order.order_number}
              </h1>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                isDelivered ? 'bg-emerald-100 text-emerald-800' : isCancelled ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {order.status.replace(/_/g, ' ')}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                order.payment_status === 'PAID'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{order.payment_method?.startsWith('RAZORPAY_') ? 'Razorpay' : order.payment_method}: {order.payment_status}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenInvoice}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Tax Invoice</span>
            </button>
          </div>
        </div>

        {/* Delivery OTP Highlight Card */}
        {order.delivery_otp && !isDelivered && !isCancelled && (
          <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0">
                <KeyRound className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="text-xs text-emerald-200 font-semibold uppercase tracking-wider">
                  Secure Delivery OTP
                </div>
                <p className="text-xs text-emerald-100 max-w-sm mt-0.5">
                  Share this 4-digit code with the delivery partner ONLY upon receiving your grocery package.
                </p>
              </div>
            </div>
            <div className="bg-white text-slate-900 font-black text-2xl font-mono px-5 py-2.5 rounded-2xl tracking-widest shadow-lg shrink-0">
              {order.delivery_otp}
            </div>
          </div>
        )}

        {/* Live Stepper */}
        {!isCancelled && (
          <div className="pt-4 pb-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6">
              Live Delivery Progress
            </h3>
            <div className="grid grid-cols-5 gap-2 text-center relative">
              {ORDER_STEPS.map((s, idx) => {
                const isPassed = idx <= currentStepIdx
                const isCurrent = idx === currentStepIdx
                return (
                  <div key={s.key} className="flex flex-col items-center space-y-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition duration-300 ${
                        isPassed
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 shadow-sm'
                          : 'bg-slate-100 text-slate-400 border border-slate-200'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                    </div>
                    <div>
                      <div className={`text-xs font-bold leading-tight ${isCurrent ? 'text-emerald-700 font-black' : isPassed ? 'text-slate-800' : 'text-slate-400'}`}>
                        {s.label}
                      </div>
                      <div className="hidden sm:block text-[10px] text-slate-400 mt-0.5">
                        {s.desc}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Assigned Executive Card */}
        {order.assigned_driver && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                {order.assigned_driver.name[0]}
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium">Assigned Delivery Partner</div>
                <div className="text-sm font-bold text-slate-900">{order.assigned_driver.name}</div>
                <div className="text-xs text-slate-500">{order.assigned_driver.vehicle}</div>
              </div>
            </div>
            <a
              href={`tel:${order.assigned_driver.phone}`}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-xs"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Partner</span>
            </a>
          </div>
        )}
      </div>

      {/* Order Details & Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Items list */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            Items in this Order ({order.items?.length || 0})
          </h3>
          <div className="space-y-3 divide-y divide-slate-100">
            {order.items?.map((it) => (
              <div key={it.id} className="pt-3 first:pt-0 flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold text-slate-800">
                    {it.quantity}x {it.product_name}
                  </div>
                  {it.variant_name && (
                    <div className="text-slate-400 text-[11px]">{it.variant_name}</div>
                  )}
                </div>
                <span className="font-bold text-slate-900">{formatINR(it.total_price)}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Item Subtotal</span>
              <span className="font-semibold text-slate-800">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{Number(order.delivery_fee) === 0 ? 'FREE' : formatINR(order.delivery_fee)}</span>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon Discount ({order.coupon_code})</span>
                <span>-{formatINR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Paid ({order.payment_method})</span>
              <span className="text-emerald-700">{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Right: Address & Slot */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Delivery Address</span>
            </h3>
            {order.shipping_address && (
              <div className="text-xs text-slate-600 space-y-0.5 mt-2">
                <div className="font-bold text-slate-900">{order.shipping_address.recipient_name}</div>
                <div>{order.shipping_address.house_flat_no}, {order.shipping_address.apartment_road}</div>
                {order.shipping_address.landmark && <div>Landmark: {order.shipping_address.landmark}</div>}
                <div>{order.shipping_address.city} - {order.shipping_address.pincode}</div>
                <div className="font-mono text-slate-500 mt-1">Ph: {order.shipping_address.phone}</div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Delivery Slot</span>
            </h3>
            <div className="text-xs text-slate-700 mt-2 space-y-0.5">
              <div className="font-bold">{order.delivery_slot?.name}</div>
              <div className="text-slate-500 font-mono">Date: {order.delivery_date}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Invoice Modal Preview */}
      {showInvoice && invoiceData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">{invoiceData.store.name}</h3>
                <div className="text-xs text-slate-500">{invoiceData.store.address}, {invoiceData.store.city}</div>
                <div className="text-[11px] font-mono text-slate-400">GSTIN: {invoiceData.store.gstin} | FSSAI: {invoiceData.store.fssai}</div>
              </div>
              <button
                onClick={() => setShowInvoice(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg"
              >
                Close
              </button>
            </div>

            <div className="flex justify-between text-xs font-semibold text-slate-700 bg-slate-50 p-3 rounded-xl">
              <div>
                <div>Invoice #: <span className="font-mono text-slate-900">{invoiceData.invoice_number}</span></div>
                <div>Order #: <span className="font-mono text-slate-900">{invoiceData.order_number}</span></div>
              </div>
              <div className="text-right">
                <div>Date: {invoiceData.date}</div>
                <div className="text-emerald-700 uppercase">{invoiceData.payment_status} ({invoiceData.payment_method})</div>
              </div>
            </div>

            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-2">Item Description</th>
                  <th className="py-2 text-center">HSN</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceData.items.map((it: any, idx: number) => (
                  <tr key={idx}>
                    <td className="py-2 font-medium">{it.name}</td>
                    <td className="py-2 text-center font-mono text-slate-400">{it.hsn}</td>
                    <td className="py-2 text-center font-bold">{it.qty}</td>
                    <td className="py-2 text-right">{formatINR(it.price)}</td>
                    <td className="py-2 text-right font-bold">{formatINR(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-slate-200 pt-3 space-y-1 text-xs text-right">
              <div>Subtotal: <span className="font-semibold">{formatINR(invoiceData.subtotal)}</span></div>
              <div>Delivery: <span className="font-semibold">{formatINR(invoiceData.delivery_fee)}</span></div>
              {invoiceData.discount_amount > 0 && (
                <div className="text-emerald-700">Discount: -{formatINR(invoiceData.discount_amount)}</div>
              )}
              <div className="text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                Grand Total: {formatINR(invoiceData.total_amount)}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
