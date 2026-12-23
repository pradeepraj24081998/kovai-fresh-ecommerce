'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useCartStore, useAuthStore } from '@/lib/store'
import { Address, DeliverySlot } from '@/lib/types'
import { formatINR } from '@/lib/utils'
import confetti from 'canvas-confetti'
import {
  MapPin,
  Clock,
  CheckCircle2,
  CreditCard,
  Banknote,
  ShieldCheck,
  Plus,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  QrCode,
  Tag,
  Navigation,
  Loader2,
  AlertCircle,
  X,
  Smartphone,
  Building2,
  Lock,
  Check,
  RefreshCw,
  ExternalLink
} from 'lucide-react'
import Script from 'next/script'

export default function CheckoutPage() {
  const router = useRouter()
  const { cart, clearCart, setCart } = useCartStore()
  const { user } = useAuthStore()

  const [step, setStep] = useState<number>(1)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string>('')
  const [slots, setSlots] = useState<DeliverySlot[]>([])
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')
  const [deliveryDate, setDeliveryDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<string>('RAZORPAY_UPI')
  const [specialInstructions, setSpecialInstructions] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [storeSettings, setStoreSettings] = useState<any>(null)

  // Razorpay Test Integration Modal State
  const [showRazorpayModal, setShowRazorpayModal] = useState<boolean>(false)
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    orderId: string
    orderNumber: string
    gatewayOrderId: string
    amount: number
    keyId: string
    currency: string
    customerName: string
    customerEmail: string
    customerPhone: string
    isMock: boolean
  } | null>(null)
  const [razorpayTab, setRazorpayTab] = useState<'UPI' | 'CARD' | 'NETBANKING'>('UPI')
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false)
  const [paymentStepText, setPaymentStepText] = useState<string>('')
  const [testCardNumber, setTestCardNumber] = useState<string>('4111 2222 3333 4444')
  const [testCardExpiry, setTestCardExpiry] = useState<string>('12/28')
  const [testCardCvv, setTestCardCvv] = useState<string>('123')
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('Google Pay')
  const [selectedBank, setSelectedBank] = useState<string>('HDFC Bank')

  // Coupon state
  const [checkoutCouponInput, setCheckoutCouponInput] = useState<string>('')
  const [isApplyingCoupon, setIsApplyingCoupon] = useState<boolean>(false)
  const [couponFeedback, setCouponFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Auto-apply saved coupon from homepage if cart is eligible
  useEffect(() => {
    const pending = typeof window !== 'undefined' ? localStorage.getItem('pending_coupon') : null
    if (pending && cart && !cart.coupon) {
      const subtotal = Number(cart.subtotal || 0)
      if (subtotal >= 499) {
        api.post<any>('/cart/apply-coupon/', { code: pending })
          .then(updatedCart => {
            setCart(updatedCart)
            setCouponFeedback({
              text: `Welcome coupon "${pending}" automatically applied! Saved ₹${Number(updatedCart.discount_amount || 0).toFixed(0)}.`,
              type: 'success'
            })
            try { localStorage.removeItem('pending_coupon') } catch (e) {}
          })
          .catch(() => {})
      }
    }
  }, [cart?.subtotal, cart?.coupon])

  const handleApplyCheckoutCoupon = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!checkoutCouponInput.trim()) return
    setIsApplyingCoupon(true)
    setCouponFeedback(null)
    try {
      const code = checkoutCouponInput.trim().toUpperCase()
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code })
      setCart(updatedCart)
      setCouponFeedback({ text: `Coupon "${code}" applied successfully!`, type: 'success' })
      setCheckoutCouponInput('')
      try { localStorage.removeItem('pending_coupon') } catch (e) {}
    } catch (err: any) {
      setCouponFeedback({ text: err.message || 'Failed to apply coupon', type: 'error' })
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleRemoveCheckoutCoupon = async () => {
    try {
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code: '' })
      setCart(updatedCart)
      setCouponFeedback(null)
    } catch (err: any) {
      setCouponFeedback({ text: err.message || 'Failed to remove coupon', type: 'error' })
    }
  }

  const handleApplySpecificCoupon = async (code: string) => {
    setIsApplyingCoupon(true)
    setCouponFeedback(null)
    try {
      const updatedCart = await api.post<any>('/cart/apply-coupon/', { code })
      setCart(updatedCart)
      setCouponFeedback({
        text: `Coupon "${code}" applied! Saved ${formatINR(updatedCart.discount_amount)}.`,
        type: 'success'
      })
      try { localStorage.removeItem('pending_coupon') } catch (e) {}
    } catch (err: any) {
      setCouponFeedback({ text: err.message || `Could not apply ${code}`, type: 'error' })
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  // New Address form
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [newAddress, setNewAddress] = useState({
    recipient_name: '',
    phone: '',
    house_flat_no: '',
    apartment_road: '',
    landmark: '',
    city: 'Coimbatore',
    pincode: '641012',
    type: 'HOME',
  })
  const [isDetectingAddressGPS, setIsDetectingAddressGPS] = useState(false)

  const handleAutoFillAddressGPS = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      alert('Geolocation is not supported by your browser')
      return
    }
    setIsDetectingAddressGPS(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 4000)
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            { signal: controller.signal }
          )
          clearTimeout(timeoutId)
          if (res.ok) {
            const data = await res.json()
            const addr = data.address || {}
            setNewAddress(prev => ({
              ...prev,
              apartment_road: addr.road || addr.suburb || addr.neighbourhood || prev.apartment_road,
              landmark: addr.neighbourhood || addr.suburb || prev.landmark,
              city: addr.city || addr.town || addr.district || 'Coimbatore',
              pincode: addr.postcode || prev.pincode || '641002',
            }))
          }
        } catch {
          // ignore
        } finally {
          setIsDetectingAddressGPS(false)
        }
      },
      () => {
        setIsDetectingAddressGPS(false)
        alert('Could not access GPS location. Please allow location access in your browser.')
      },
      { timeout: 8000, enableHighAccuracy: true }
    )
  }

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('access_token')
    if (!token) {
      router.push('/login?redirect=/checkout')
      return
    }

    // Load addresses
    api.get<any>('/customers/addresses/')
      .then(res => {
        const list = res.results || res || []
        setAddresses(list)
        if (list.length > 0) {
          const defaultAddr = list.find((a: any) => a.is_default) || list[0]
          setSelectedAddressId(defaultAddr.id)
        }
      })
      .catch(() => {})

    // Load store settings (min order amount, free delivery threshold)
    api.get<any>('/settings/store/')
      .then(res => setStoreSettings(res))
      .catch(() => {})

    // Load available delivery slots for the selected date
    loadSlots(deliveryDate)
  }, [router, deliveryDate])

  const loadSlots = async (date: string) => {
    try {
      const res = await api.get<any[]>('/delivery/slots/available_for_date/', { params: { date } })
      setSlots(res || [])
      const firstAvailable = res.find(s => s.is_available)
      if (firstAvailable) {
        setSelectedSlotId(firstAvailable.id)
      }
    } catch (err) {
      console.error("Failed to load slots:", err)
    }
  }

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const created = await api.post<Address>('/customers/addresses/', newAddress)
      setAddresses(prev => [created, ...prev])
      setSelectedAddressId(created.id)
      setShowAddressForm(false)
    } catch (err: any) {
      alert(err.message || 'Failed to save address')
    }
  }

  const handlePlaceOrder = async () => {
    if (!cart || cart.items.length === 0) {
      alert("Your basket is empty.")
      return
    }
    if (!selectedAddressId) {
      alert("Please select or add a delivery address.")
      setStep(1)
      return
    }
    if (!selectedSlotId) {
      alert("Please choose a delivery time slot.")
      setStep(2)
      return
    }

    const minOrderAmount = Number(storeSettings?.min_order_amount || 0)
    const cartSubtotal = Number(cart?.subtotal || 0)
    if (minOrderAmount > 0 && cartSubtotal < minOrderAmount) {
      setErrorMessage(`Minimum supermarket order amount of ₹${minOrderAmount} required. Please add ₹${(minOrderAmount - cartSubtotal).toFixed(2)} more items to proceed.`)
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const orderData: any = await api.post('/orders/orders/', {
        cart_id: cart.id,
        address_id: selectedAddressId,
        slot_id: selectedSlotId,
        delivery_date: deliveryDate,
        payment_method: paymentMethod,
        special_instructions: specialInstructions,
      })

      // If Razorpay online payment chosen, initiate Razorpay order
      if (paymentMethod.startsWith('RAZORPAY_')) {
        const paymentOrder: any = await api.post('/payments/create-order/', {
          order_id: orderData.id,
        })

        // Check if real Razorpay Checkout SDK is available with valid non-mock test key
        const isRealRazorpay = !paymentOrder.is_mock &&
                               typeof window !== 'undefined' &&
                               (window as any).Razorpay &&
                               paymentOrder.key_id &&
                               !paymentOrder.key_id.startsWith('rzp_test_supermarket_mock')

        if (isRealRazorpay) {
          // Launch official Razorpay Checkout modal
          const options = {
            key: paymentOrder.key_id,
            amount: Math.round(Number(paymentOrder.amount) * 100),
            currency: paymentOrder.currency || 'INR',
            name: 'Kovai Fresh Supermarket',
            description: `Order #${orderData.order_number}`,
            order_id: paymentOrder.gateway_order_id,
            prefill: {
              name: paymentOrder.customer_name || (user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : ''),
              email: paymentOrder.customer_email || user?.email || '',
              contact: paymentOrder.customer_phone || user?.phone || '',
            },
            theme: {
              color: '#059669',
            },
            handler: async function (response: any) {
              await completePaymentVerification(
                orderData.id,
                response.razorpay_order_id,
                response.razorpay_payment_id,
                response.razorpay_signature,
                orderData.order_number
              )
            },
            modal: {
              ondismiss: function () {
                setErrorMessage('Razorpay payment was cancelled. You can retry payment or choose Cash on Delivery.')
                setIsSubmitting(false)
              }
            }
          }
          const rzp = new (window as any).Razorpay(options)
          rzp.open()
          return
        } else {
          // Open authentic built-in Razorpay Test Simulator Modal
          setPendingPaymentData({
            orderId: orderData.id,
            orderNumber: orderData.order_number,
            gatewayOrderId: paymentOrder.gateway_order_id,
            amount: Number(paymentOrder.amount || orderData.total_amount),
            keyId: paymentOrder.key_id,
            currency: paymentOrder.currency || 'INR',
            customerName: paymentOrder.customer_name || (user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : ''),
            customerEmail: paymentOrder.customer_email || user?.email || '',
            customerPhone: paymentOrder.customer_phone || user?.phone || '',
            isMock: paymentOrder.is_mock
          })
          if (paymentMethod === 'RAZORPAY_CARD') setRazorpayTab('CARD')
          else if (paymentMethod === 'RAZORPAY_NETBANKING') setRazorpayTab('NETBANKING')
          else setRazorpayTab('UPI')
          setShowRazorpayModal(true)
          setIsSubmitting(false)
          return
        }
      }

      // If Cash on Delivery (COD):
      finishOrderSuccess(orderData.order_number)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to place order. Please try again.')
      setIsSubmitting(false)
    }
  }

  const completePaymentVerification = async (
    orderId: string,
    gatewayOrderId: string,
    gatewayPaymentId: string,
    gatewaySignature: string,
    orderNumber: string
  ) => {
    setIsProcessingPayment(true)
    setPaymentStepText('Verifying HMAC-SHA256 signature with Razorpay...')
    try {
      await api.post('/payments/verify/', {
        order_id: orderId,
        gateway_order_id: gatewayOrderId,
        gateway_payment_id: gatewayPaymentId,
        gateway_signature: gatewaySignature,
      })
      setPaymentStepText('Payment captured! Redirecting to live tracking...')
      await new Promise(r => setTimeout(r, 400))
      setShowRazorpayModal(false)
      finishOrderSuccess(orderNumber)
    } catch (err: any) {
      alert(err.message || 'Payment verification failed.')
      setIsProcessingPayment(false)
      setPaymentStepText('')
    }
  }

  const finishOrderSuccess = (orderNumber: string) => {
    confetti({
      particleCount: 120,
      spread: 75,
      origin: { y: 0.6 }
    })
    setCart(null)
    router.push(`/orders/${orderNumber}`)
  }

  const handleSimulateRazorpaySuccess = async () => {
    if (!pendingPaymentData) return
    setIsProcessingPayment(true)
    setPaymentStepText('Connecting to Razorpay Test Gateway...')
    await new Promise(r => setTimeout(r, 500))
    setPaymentStepText('Authorizing test transaction with issuing bank...')
    await new Promise(r => setTimeout(r, 500))
    const testPaymentId = `pay_test_${Math.random().toString(36).substring(2, 11)}`
    await completePaymentVerification(
      pendingPaymentData.orderId,
      pendingPaymentData.gatewayOrderId,
      testPaymentId,
      'verified_test_signature',
      pendingPaymentData.orderNumber
    )
  }

  const handleSimulateRazorpayFailure = () => {
    setShowRazorpayModal(false)
    setErrorMessage('Razorpay test payment was cancelled. Your basket remains intact — you may retry or choose Cash on Delivery.')
    setIsProcessingPayment(false)
    setPaymentStepText('')
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Your Basket is Empty</h2>
        <p className="text-xs text-slate-500 mt-1">Please add items to your basket before proceeding to checkout.</p>
        <button
          onClick={() => router.push('/products')}
          className="mt-5 bg-emerald-600 text-white font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition"
        >
          Explore Supermarket Items
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Stepper Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Supermarket Checkout
        </h1>
        <div className="flex items-center gap-2 mt-4 text-xs font-bold">
          <button
            onClick={() => setStep(1)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              step >= 1 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <span>1. Address</span>
          </button>
          <span className="text-slate-300">→</span>
          <button
            onClick={() => setStep(2)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              step >= 2 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <span>2. Delivery Slot</span>
          </button>
          <span className="text-slate-300">→</span>
          <button
            onClick={() => setStep(3)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              step >= 3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <span>3. Payment</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Steps Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: Address */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Delivery Address</h3>
              </div>
              <button
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Address</span>
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleCreateAddress} className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                  <span className="text-xs font-bold text-slate-800">New Address Details</span>
                  <button
                    type="button"
                    onClick={handleAutoFillAddressGPS}
                    disabled={isDetectingAddressGPS}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold rounded-lg transition disabled:opacity-60"
                  >
                    {isDetectingAddressGPS ? (
                      <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                    )}
                    <span>{isDetectingAddressGPS ? 'Detecting Location...' : 'Auto-Fill with Live GPS'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">Full Name</label>
                    <input
                      type="text"
                      required
                      value={newAddress.recipient_name}
                      onChange={e => setNewAddress({ ...newAddress, recipient_name: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">Phone Number</label>
                    <input
                      type="text"
                      required
                      value={newAddress.phone}
                      onChange={e => setNewAddress({ ...newAddress, phone: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">House / Flat No.</label>
                    <input
                      type="text"
                      required
                      value={newAddress.house_flat_no}
                      onChange={e => setNewAddress({ ...newAddress, house_flat_no: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">Apartment / Road</label>
                    <input
                      type="text"
                      required
                      value={newAddress.apartment_road}
                      onChange={e => setNewAddress({ ...newAddress, apartment_road: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">Landmark</label>
                    <input
                      type="text"
                      value={newAddress.landmark}
                      onChange={e => setNewAddress({ ...newAddress, landmark: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">City</label>
                    <input
                      type="text"
                      required
                      value={newAddress.city}
                      onChange={e => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">Pincode</label>
                    <input
                      type="text"
                      required
                      value={newAddress.pincode}
                      onChange={e => setNewAddress({ ...newAddress, pincode: e.target.value })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="text-xs px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}

            {/* Address List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id
                return (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded uppercase">
                        {addr.type}
                      </span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <div className="text-xs font-bold text-slate-800">{addr.recipient_name}</div>
                    <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                      {addr.house_flat_no}, {addr.apartment_road}, {addr.city} - {addr.pincode}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-1">Ph: {addr.phone}</div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* STEP 2: Delivery Slot */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Select Delivery Slot</h3>
              </div>
              <input
                type="date"
                value={deliveryDate}
                onChange={e => setDeliveryDate(e.target.value)}
                className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {slots.map((s) => {
                const isSelected = selectedSlotId === s.id
                return (
                  <button
                    key={s.id}
                    disabled={!s.is_available}
                    onClick={() => setSelectedSlotId(s.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      !s.is_available
                        ? 'opacity-40 bg-slate-50 border-slate-200 cursor-not-allowed'
                        : isSelected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold">{s?.name || 'Delivery Slot'}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {s?.start_time || s?.startTime || '07:00'} - {s?.end_time || s?.endTime || '21:00'}
                    </div>
                    <div className="text-[10px] font-semibold mt-1">
                      {s?.is_available !== false ? (
                        <span className="text-emerald-700">Available</span>
                      ) : (
                        <span className="text-rose-600">Slot Full</span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* STEP 3: Payment Method */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Payment Method</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* UPI */}
              <label
                onClick={() => setPaymentMethod('RAZORPAY_UPI')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'RAZORPAY_UPI' ? 'border-emerald-600 bg-emerald-50/50 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <QrCode className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">UPI / QR (Instant)</div>
                  <div className="text-[11px] text-slate-500">Google Pay, PhonePe, Paytm, BHIM</div>
                </div>
              </label>

              {/* Cards */}
              <label
                onClick={() => setPaymentMethod('RAZORPAY_CARD')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'RAZORPAY_CARD' ? 'border-emerald-600 bg-emerald-50/50 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <CreditCard className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Credit / Debit Cards</div>
                  <div className="text-[11px] text-slate-500">Visa, Mastercard, RuPay</div>
                </div>
              </label>

              {/* Net Banking */}
              <label
                onClick={() => setPaymentMethod('RAZORPAY_NETBANKING')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'RAZORPAY_NETBANKING' ? 'border-emerald-600 bg-emerald-50/50 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Net Banking</div>
                  <div className="text-[11px] text-slate-500">All major Indian banks supported</div>
                </div>
              </label>

              {/* Cash on Delivery */}
              <label
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'COD' ? 'border-emerald-600 bg-emerald-50/50 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Banknote className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Cash on Delivery (COD)</div>
                  <div className="text-[11px] text-slate-500">Pay by Cash or UPI on arrival</div>
                </div>
              </label>
            </div>

            {/* Special Instructions */}
            <div className="pt-2">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Special Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Leave package with apartment security, do not ring bell if baby is sleeping..."
                value={specialInstructions}
                onChange={e => setSpecialInstructions(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Sidebar Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm pb-3 border-b border-slate-100">
              Order Bill Summary ({cart.item_count} items)
            </h3>

            {/* Items mini list */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 text-xs">
              {cart.items.map((it) => (
                <div key={it.id} className="flex justify-between items-center text-slate-700">
                  <div className="truncate max-w-[190px]">
                    <span className="font-bold">{it.quantity}x</span> {it.product.name}
                  </div>
                  <span className="font-semibold">{formatINR(it.total_price)}</span>
                </div>
              ))}
            </div>

            {/* Promo / Coupon Box */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              {cart.coupon ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-800">
                        Code &quot;{cart.coupon.code}&quot; Applied!
                      </div>
                      <div className="text-[11px] text-emerald-600 font-medium">
                        Saved {formatINR(cart.discount_amount)} on this order
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCheckoutCoupon}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-800 px-2 py-1"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <form onSubmit={handleApplyCheckoutCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter promo code (e.g. FRESH100)"
                      value={checkoutCouponInput}
                      onChange={e => setCheckoutCouponInput(e.target.value.toUpperCase())}
                      className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase font-semibold text-slate-800 placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      disabled={isApplyingCoupon || !checkoutCouponInput.trim()}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition disabled:opacity-50"
                    >
                      {isApplyingCoupon ? '...' : 'Apply'}
                    </button>
                  </form>

                  {/* 1-click coupon suggestion */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleApplySpecificCoupon('FRESH100')}
                      disabled={isApplyingCoupon}
                      className="text-[11px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1 transition"
                    >
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>Use <strong>FRESH100</strong> (Flat ₹100 OFF)</span>
                    </button>
                  </div>
                </div>
              )}

              {couponFeedback && (
                <p className={`text-[11px] font-semibold ${couponFeedback.type === 'error' ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {couponFeedback.text}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 pt-3 border-t border-slate-100">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-slate-800">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span>
                  {Number(cart.delivery_fee) === 0 ? (
                    <span className="text-emerald-600 font-bold">FREE</span>
                  ) : (
                    formatINR(cart.delivery_fee)
                  )}
                </span>
              </div>
              {Number(cart.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Promo Discount ({cart.coupon?.code})</span>
                  <span>-{formatINR(cart.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-200">
                <span>To Pay</span>
                <span className="text-emerald-700">{formatINR(cart.grand_total)}</span>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMessage}
              </div>
            )}

            {/* Minimum Order Threshold Banner */}
            {Number(storeSettings?.min_order_amount || 0) > 0 && Number(cart?.subtotal || 0) < Number(storeSettings?.min_order_amount || 0) && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Minimum order of {formatINR(storeSettings.min_order_amount)} required.</span>
                  <span className="text-[11px] text-amber-700">Add {formatINR(Number(storeSettings.min_order_amount) - Number(cart?.subtotal || 0))} more items to complete your checkout.</span>
                </div>
              </div>
            )}

            <button
              onClick={handlePlaceOrder}
              disabled={isSubmitting || (Number(storeSettings?.min_order_amount || 0) > 0 && Number(cart?.subtotal || 0) < Number(storeSettings?.min_order_amount || 0))}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-600/25 transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isSubmitting ? (
                <span>Confirming Order...</span>
              ) : (Number(storeSettings?.min_order_amount || 0) > 0 && Number(cart?.subtotal || 0) < Number(storeSettings?.min_order_amount || 0)) ? (
                <span>Min. Order {formatINR(storeSettings.min_order_amount)} Required</span>
              ) : (
                <>
                  <span>Place Supermarket Order</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Safe & Secure 256-Bit SSL Encrypted Checkout</span>
            </div>
          </div>
        </div>
      </div>

      {/* Official Razorpay Checkout JS Loader */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* RAZORPAY TEST GATEWAY MODAL */}
      {showRazorpayModal && pendingPaymentData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full border border-slate-200 text-slate-800">
            {/* Razorpay Brand Header */}
            <div className="bg-[#0c2340] text-white p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex items-center font-black tracking-wider text-base text-blue-400">
                    <span className="text-white">RAZOR</span>PAY
                  </div>
                  <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Test Mode
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSimulateRazorpayFailure}
                  disabled={isProcessingPayment}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition"
                  title="Cancel Payment"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="text-xs text-blue-200 font-medium">Paying to</div>
                <div className="text-sm font-bold text-white">Kovai Fresh Supermarket</div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                  Order #{pendingPaymentData.orderNumber} • Ref: {pendingPaymentData.gatewayOrderId}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-baseline justify-between">
                <span className="text-xs text-slate-300">Amount Payable:</span>
                <span className="text-2xl font-black text-white">
                  {formatINR(pendingPaymentData.amount)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50 text-xs font-bold text-slate-600">
              <button
                type="button"
                onClick={() => setRazorpayTab('UPI')}
                className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  razorpayTab === 'UPI'
                    ? 'border-blue-600 text-blue-600 bg-white shadow-xs'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>UPI / QR</span>
              </button>
              <button
                type="button"
                onClick={() => setRazorpayTab('CARD')}
                className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  razorpayTab === 'CARD'
                    ? 'border-blue-600 text-blue-600 bg-white shadow-xs'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setRazorpayTab('NETBANKING')}
                className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  razorpayTab === 'NETBANKING'
                    ? 'border-blue-600 text-blue-600 bg-white shadow-xs'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Net Banking</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-5 space-y-4">
              {/* TAB 1: UPI */}
              {razorpayTab === 'UPI' && (
                <div className="space-y-4">
                  <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex items-center gap-4">
                    {/* Simulated QR Code Graphic */}
                    <div className="w-24 h-24 bg-white p-2 rounded-xl border border-slate-200 shadow-xs shrink-0 flex flex-col items-center justify-center relative group">
                      <div className="grid grid-cols-4 gap-1 w-full h-full p-1 bg-slate-100 rounded">
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-transparent"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-transparent"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-transparent"></div>
                        <div className="bg-transparent"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                        <div className="bg-slate-800 rounded-xs"></div>
                      </div>
                      <span className="text-[8px] font-bold text-blue-700 mt-1 uppercase tracking-tight">
                        Scan & Pay
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="font-bold text-slate-800">Scan QR Code or Tap App</div>
                      <div className="text-[11px] text-slate-500">
                        Supports Google Pay, PhonePe, Paytm, CRED & BHIM UPI.
                      </div>
                      <div className="text-[11px] font-mono text-blue-600 bg-white px-2 py-0.5 rounded border border-blue-200 inline-block">
                        success@razorpay
                      </div>
                    </div>
                  </div>

                  {/* UPI App Selection */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-600 mb-2 uppercase tracking-wider">
                      Select UPI Test App
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['Google Pay', 'PhonePe', 'Paytm'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setSelectedUpiApp(app)}
                          className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                            selectedUpiApp === app
                              ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>{app}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSimulateRazorpaySuccess}
                    disabled={isProcessingPayment}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessingPayment ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Pay {formatINR(pendingPaymentData.amount)} via {selectedUpiApp}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* TAB 2: CARDS */}
              {razorpayTab === 'CARD' && (
                <div className="space-y-4">
                  {/* Stylized Test Card Preview */}
                  <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-4 rounded-2xl shadow-md border border-slate-700/50 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-blue-300">Razorpay Test Card</span>
                      <span className="font-mono text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">VISA TEST</span>
                    </div>
                    <div className="font-mono text-base tracking-widest font-bold text-slate-100">
                      {testCardNumber}
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                      <div>
                        <div className="text-[9px] uppercase">Cardholder</div>
                        <div className="text-white font-medium truncate max-w-[150px]">
                          {pendingPaymentData.customerName || 'Test Customer'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase">Expires</div>
                        <div className="text-white font-medium">{testCardExpiry}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase">CVV</div>
                        <div className="text-white font-medium">{testCardCvv}</div>
                      </div>
                    </div>
                  </div>

                  {/* Card Form Inputs */}
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">Card Number (Sandbox Test)</label>
                      <input
                        type="text"
                        value={testCardNumber}
                        onChange={e => setTestCardNumber(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 font-mono bg-slate-50"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">Valid Thru</label>
                        <input
                          type="text"
                          value={testCardExpiry}
                          onChange={e => setTestCardExpiry(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-xl border border-slate-200 font-mono bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">CVV</label>
                        <input
                          type="password"
                          value={testCardCvv}
                          maxLength={3}
                          onChange={e => setTestCardCvv(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-xl border border-slate-200 font-mono bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSimulateRazorpaySuccess}
                    disabled={isProcessingPayment}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessingPayment ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Pay {formatINR(pendingPaymentData.amount)} with Test Card</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* TAB 3: NETBANKING */}
              {razorpayTab === 'NETBANKING' && (
                <div className="space-y-4">
                  <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    Popular Indian Banks (Test Sandbox)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'].map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition flex items-center justify-between ${
                          selectedBank === bank
                            ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{bank}</span>
                        {selectedBank === bank && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSimulateRazorpaySuccess}
                    disabled={isProcessingPayment}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessingPayment ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Authorize Payment via {selectedBank}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Processing Progress Bar */}
              {isProcessingPayment && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center gap-2 animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                  <span className="font-medium">{paymentStepText}</span>
                </div>
              )}

              {/* Cancel / Simulate Decline Button */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleSimulateRazorpayFailure}
                  disabled={isProcessingPayment}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold hover:underline"
                >
                  Simulate Payment Failure / Cancel
                </button>
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>256-bit Encrypted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
