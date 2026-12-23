'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { formatINR } from '@/lib/utils'
import {
  Truck,
  MapPin,
  Phone,
  CheckCircle2,
  Navigation,
  KeyRound,
  AlertCircle,
  Clock,
  LogOut,
  ShoppingBag,
  ArrowRight,
  ShieldCheck
} from 'lucide-react'

export default function DriverPortalPage() {
  const router = useRouter()
  const { user, logout, initAuth } = useAuthStore()

  const [isOnline, setIsOnline] = useState(true)
  const [assignments, setAssignments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // OTP Modal State
  const [activeAssignment, setActiveAssignment] = useState<any>(null)
  const [enteredOtp, setEnteredOtp] = useState('')
  const [codCollected, setCodCollected] = useState('')
  const [otpError, setOtpError] = useState('')
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false)

  const loadAssignments = async () => {
    try {
      const res: any = await api.get('/delivery/assignments/')
      const list = Array.isArray(res) ? res : (res?.results || [])
      setAssignments(list)
    } catch (err) {
      console.error("Failed to load driver assignments:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    initAuth()
    const token = localStorage.getItem('access_token')
    if (!token) {
      router.push('/login?redirect=/driver')
      return
    }
    loadAssignments()
  }, [router, initAuth])

  const handleUpdateStatus = async (assignmentId: string, newStatus: string) => {
    try {
      await api.post(`/delivery/assignments/${assignmentId}/update_status/`, {
        status: newStatus,
      })
      loadAssignments()
    } catch (err: any) {
      alert(err.message || 'Status update failed')
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!enteredOtp || enteredOtp.length !== 4) {
      setOtpError('Please enter the 4-digit Delivery OTP provided by customer.')
      return
    }

    setIsSubmittingOtp(true)
    setOtpError('')

    try {
      await api.post(`/delivery/assignments/${activeAssignment.id}/verify_otp/`, {
        otp: enteredOtp,
        cod_collected: codCollected ? parseFloat(codCollected) : 0,
      })
      setActiveAssignment(null)
      setEnteredOtp('')
      setCodCollected('')
      loadAssignments()
      alert("Delivery marked completed successfully!")
    } catch (err: any) {
      setOtpError(err.message || 'Invalid Delivery OTP.')
    } finally {
      setIsSubmittingOtp(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="bg-slate-900 text-white p-4 sticky top-0 z-30 shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-md">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Delivery Executive</div>
              <h1 className="text-sm font-black">{user?.first_name || 'Muthu Vel'} (Ather EV)</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsOnline(!isOnline)}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition ${
                isOnline ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-rose-500/20 border-rose-400 text-rose-300'
              }`}
            >
              {isOnline ? '● Online' : '○ Offline'}
            </button>
            <Link
              href="/"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              title="Store"
            >
              <ShoppingBag className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-md w-full mx-auto p-4 space-y-4">
        {/* Deliveries Count Banner */}
        <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Deliveries</div>
            <div className="text-2xl font-black text-slate-900">{assignments.length} Assigned</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-400">Total Completed</div>
            <div className="text-lg font-black text-emerald-700">14 Orders</div>
          </div>
        </div>

        {/* Assignments List */}
        {isLoading ? (
          <div className="text-center py-12 text-slate-400 text-xs">Loading assigned orders...</div>
        ) : assignments.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center border border-slate-200 text-slate-500 text-xs space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <div className="font-bold text-slate-800">All Deliveries Complete!</div>
            <p className="text-slate-400">New orders will automatically appear here when dispatched by the store manager.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {assignments.map((asg) => {
              const isDelivered = asg.status === 'DELIVERED'
              const isCOD = asg.payment_method === 'COD'

              return (
                <div
                  key={asg.id}
                  className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900">
                        #{asg.order_number}
                      </span>
                      <div className="text-[10px] text-slate-400">Status: <strong className="text-slate-700">{asg.status.replace(/_/g, ' ')}</strong></div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-emerald-700">{formatINR(asg.order_total)}</span>
                      <div className={`text-[10px] font-bold ${isCOD ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {isCOD ? '● Collect COD' : '✓ Prepaid Online'}
                      </div>
                    </div>
                  </div>

                  {/* Customer & Address */}
                  {asg.delivery_address && (
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-slate-900">{asg.delivery_address.recipient_name}</div>
                      <div className="text-slate-500 line-clamp-2">
                        {asg.delivery_address.house_flat_no}, {asg.delivery_address.apartment_road}, {asg.delivery_address.city} - {asg.delivery_address.pincode}
                      </div>
                    </div>
                  )}

                  {/* Navigation & Call Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(
                        asg.delivery_address
                          ? `${asg.delivery_address.house_flat_no}, ${asg.delivery_address.apartment_road}, ${asg.delivery_address.city}`
                          : 'Coimbatore'
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
                    >
                      <Navigation className="w-3.5 h-3.5 text-blue-600" />
                      <span>Maps Direction</span>
                    </a>

                    <a
                      href={`tel:${asg.delivery_address?.phone || '9876543210'}`}
                      className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Call Customer</span>
                    </a>
                  </div>

                  {/* Delivery Status Progression Buttons */}
                  <div className="pt-2 border-t border-slate-100">
                    {asg.status === 'ASSIGNED' && (
                      <button
                        onClick={() => handleUpdateStatus(asg.id, 'ACCEPTED')}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
                      >
                        Accept Delivery Trip
                      </button>
                    )}

                    {asg.status === 'ACCEPTED' && (
                      <button
                        onClick={() => handleUpdateStatus(asg.id, 'PICKED_UP')}
                        className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl text-xs transition"
                      >
                        Confirm Picked Up from Store
                      </button>
                    )}

                    {asg.status === 'PICKED_UP' && (
                      <button
                        onClick={() => handleUpdateStatus(asg.id, 'OUT_FOR_DELIVERY')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
                      >
                        Start Trip (Out for Delivery)
                      </button>
                    )}

                    {asg.status === 'OUT_FOR_DELIVERY' && (
                      <button
                        onClick={() => {
                          setActiveAssignment(asg)
                          if (isCOD) setCodCollected(String(asg.order_total))
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 animate-pulse-subtle"
                      >
                        <KeyRound className="w-4 h-4 text-amber-300" />
                        <span>Enter Customer OTP to Complete</span>
                      </button>
                    )}

                    {asg.status === 'DELIVERED' && (
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl border border-emerald-200">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Successfully Delivered & OTP Verified</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* OTP Modal */}
      {activeAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto mb-2">
                <KeyRound className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900">
                Customer Delivery OTP
              </h3>
              <p className="text-xs text-slate-500">
                Ask the customer for their 4-digit secret OTP shown on their tracking screen.
              </p>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <input
                  type="text"
                  maxLength={4}
                  required
                  placeholder="0 0 0 0"
                  value={enteredOtp}
                  onChange={e => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-3xl font-mono font-black tracking-widest py-3 rounded-2xl border-2 border-emerald-500 focus:outline-none"
                />
              </div>

              {activeAssignment.payment_method === 'COD' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Cash Amount Collected (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={codCollected}
                    onChange={e => setCodCollected(e.target.value)}
                    className="w-full text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-mono"
                  />
                </div>
              )}

              {otpError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {otpError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveAssignment(null)
                    setOtpError('')
                  }}
                  className="w-1/3 text-xs font-semibold py-2.5 rounded-xl border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingOtp || enteredOtp.length !== 4}
                  className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition disabled:opacity-50"
                >
                  {isSubmittingOtp ? 'Verifying...' : 'Verify & Complete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
