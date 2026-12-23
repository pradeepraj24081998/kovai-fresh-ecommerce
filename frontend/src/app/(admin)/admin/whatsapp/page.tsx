'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { formatINR, downloadCSV } from '@/lib/utils'
import {
  MessageSquare,
  Send,
  Download,
  Users,
  Sparkles,
  CheckCircle2,
  Copy,
  ExternalLink,
  Search,
  CheckSquare,
  Square,
  RefreshCw,
  ShoppingBag,
  Zap,
  Phone,
  Tag,
  Gift,
  ArrowRight,
  Filter,
  Check,
  X
} from 'lucide-react'

interface CustomerContact {
  id: string
  user_id: string
  name: string
  first_name: string
  email: string
  phone: string
  intl_phone: string
  city: string
  primary_address?: string
  address_type?: string
  order_count: number
  total_spent: number
  last_order_date: string | null
  role: string
}

interface CampaignPreset {
  id: string
  title: string
  icon: string
  coupon: string
  discount: string
  link: string
  templateText: string
}

const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    id: 'pongal',
    title: '🌾 Pongal Mega Harvest Special',
    icon: '🌾',
    coupon: 'PONGAL20',
    discount: '20% OFF',
    link: 'https://kovaifresh.com/products?today_deal=true',
    templateText: `🌾 வணக்கம் {name}! Kovai Fresh Supermarket பொங்கல் சிறப்பு திருவிழா தள்ளுபடி! 🌾\n\nCelebrate this festive season with 100% farm-fresh Country Tomatoes, Vegetables, Pure Ghee & Staples delivered in 25-30 minutes!\n\n💥 Festival Offer: Flat {discount} on all fresh harvest!\n🎟️ Use Coupon Code: *{coupon}*\n🛒 Order Now: {link}\n\n📞 Store Support: 1800-419-3333`
  },
  {
    id: 'diwali',
    title: '🪔 Deepavali Sweets & Staples',
    icon: '🪔',
    coupon: 'DIWALI25',
    discount: '25% OFF',
    link: 'https://kovaifresh.com/products?category=groceries-staples',
    templateText: `🪔 Vanakkam {name}! Celebrate Deepavali with Kovai Fresh! 🪔\n\nStock up on pure Cow Ghee, Premium Rice, Dry Fruits, Sweets & Groceries delivered to your doorstep!\n\n✨ Special Festival Savings: Flat {discount} on orders above ₹499!\n🎟️ Apply Code: *{coupon}*\n🛍️ Shop Deepavali Offers: {link}\n\nKovai Fresh - Farm Fresh to Your Kitchen!`
  },
  {
    id: 'mango',
    title: '🥭 Summer Mango & Fruit Carnival',
    icon: '🥭',
    coupon: 'MANGO15',
    discount: '15% OFF',
    link: 'https://kovaifresh.com/products?category=farm-fresh-produce',
    templateText: `🥭 Summer Special Harvest at Kovai Fresh! 🥭\n\nVanakkam {name}, fresh sweet Salem Bangalora, Alphonso Mangoes, and fresh fruits just arrived from our farm partner orchards!\n\n🌿 100% Naturally Ripened, Carbide-Free.\n🎟️ Use Code: *{coupon}* for extra {discount}!\n👉 Click to order fresh fruits: {link}`
  },
  {
    id: 'weekend',
    title: '⚡ Weekend Flash Deal Super Saver',
    icon: '⚡',
    coupon: 'WEEKEND100',
    discount: '₹100 OFF',
    link: 'https://kovaifresh.com',
    templateText: `⚡ WEEKEND SUPER SAVER FLASH SALE! ⚡\n\nVanakkam {name}, stock up your kitchen pantry for the weekend!\n• Farm Fresh Vegetables & Greens 🥦🍅\n• Dairy, Butter & Farm Eggs 🥛\n• Household & Kitchen Essentials 🧼\n\n🎟️ Special Voucher: Save {discount} with code *{coupon}* on orders above ₹499!\n⏳ Offer ends tonight at 11:59 PM.\n👉 Order in 25 Mins: {link}`
  },
  {
    id: 'free_delivery',
    title: '🚚 Free Express Delivery Blast',
    icon: '🚚',
    coupon: 'FREESHIP',
    discount: 'FREE DELIVERY',
    link: 'https://kovaifresh.com',
    templateText: `🚚 ZERO DELIVERY FEE ALERT! 🚚\n\nDear {name},\nEnjoy 100% Free Express 30-Min Delivery on your grocery order today!\nNo minimum cart value required.\n\n🎟️ Coupon Code: *{coupon}*\n🛒 Start Shopping: {link}\n\nKovai Fresh Express Delivery!`
  }
]

export default function WhatsAppMarketingPage() {
  const [contacts, setContacts] = useState<CustomerContact[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'HIGH_SPEND'>('ALL')
  const [presets, setPresets] = useState<CampaignPreset[]>(CAMPAIGN_PRESETS)
  const [selectedPreset, setSelectedPreset] = useState<CampaignPreset>(CAMPAIGN_PRESETS[0])
  const [customMessage, setCustomMessage] = useState(CAMPAIGN_PRESETS[0].templateText)
  const [couponCode, setCouponCode] = useState(CAMPAIGN_PRESETS[0].coupon)
  const [discountVal, setDiscountVal] = useState(CAMPAIGN_PRESETS[0].discount)
  const [targetLink, setTargetLink] = useState(CAMPAIGN_PRESETS[0].link)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [queueModalOpen, setQueueModalOpen] = useState(false)
  const [queueCurrentIndex, setQueueCurrentIndex] = useState(0)

  const loadOfferings = async () => {
    try {
      const res: any = await api.get('/promotions/offerings/')
      const list = Array.isArray(res) ? res : res.results || []
      if (list.length > 0) {
        const dynamicPresets: CampaignPreset[] = list.map((off: any) => ({
          id: off.id,
          title: `${off.season?.icon || '🎁'} ${off.title}`,
          icon: off.season?.icon || '🎁',
          coupon: off.coupon_code || '',
          discount: off.discount_label || `${off.discount_value}% OFF`,
          link: off.target_link || 'https://kovaifresh.com',
          templateText: off.whatsapp_template || ''
        }))
        setPresets(dynamicPresets)
        if (dynamicPresets.length > 0) {
          setSelectedPreset(dynamicPresets[0])
          setCouponCode(dynamicPresets[0].coupon)
          setDiscountVal(dynamicPresets[0].discount)
          setTargetLink(dynamicPresets[0].link)
          setCustomMessage(dynamicPresets[0].templateText)
        }
      }
    } catch (err: any) {
      console.error('Failed to load offerings master:', err)
    }
  }

  const loadContacts = async () => {
    setIsLoading(true)
    try {
      const res: any = await api.get('/notifications/whatsapp/contacts/')
      const list = res.contacts || []
      setContacts(list)
      // Default select all contacts with phone numbers
      const valid = new Set<string>(list.filter((c: any) => c.phone).map((c: any) => c.id))
      setSelectedIds(valid)
    } catch (err: any) {
      console.error('Failed to load whatsapp contacts:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadContacts()
    loadOfferings()
  }, [])

  const handleSelectPreset = (preset: CampaignPreset) => {
    setSelectedPreset(preset)
    setCouponCode(preset.coupon)
    setDiscountVal(preset.discount)
    setTargetLink(preset.link)
    setCustomMessage(preset.templateText)
  }

  const buildMessageForCustomer = (name: string) => {
    let msg = customMessage
    msg = msg.replace(/{name}/g, name)
    msg = msg.replace(/{coupon}/g, couponCode)
    msg = msg.replace(/{discount}/g, discountVal)
    msg = msg.replace(/{link}/g, targetLink)
    return msg
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedMsg(true)
    setTimeout(() => setCopiedMsg(false), 2500)
  }

  const openWhatsAppDirect = (contact: CustomerContact) => {
    const rawPhone = contact.intl_phone || contact.phone
    const cleanDigits = rawPhone.replace(/\D/g, '')
    const finalPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits
    const msg = buildMessageForCustomer(contact.first_name || contact.name)
    const encoded = encodeURIComponent(msg)
    const url = `https://wa.me/${finalPhone}?text=${encoded}`
    window.open(url, '_blank')
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredContacts.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredContacts.map(c => c.id)))
    }
  }

  const toggleSelectOne = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  const exportContactsCSV = () => {
    const targetContacts = contacts.filter(c => selectedIds.has(c.id))
    if (targetContacts.length === 0) return

    const headers = [
      'Full Name',
      'Phone',
      'WhatsApp International (+91)',
      'Email',
      'City',
      'Primary Delivery Address',
      'Total Orders',
      'Total Spent (INR)'
    ]
    const rows = targetContacts.map(c => [
      c.name,
      c.phone,
      `+${c.intl_phone}`,
      c.email,
      c.city,
      c.primary_address || 'No saved address',
      c.order_count,
      c.total_spent.toFixed(2),
    ])

    const filename = `kovaifresh_whatsapp_broadcast_contacts_${new Date().toISOString().slice(0, 10)}.csv`
    downloadCSV(filename, headers, rows)
  }

  const filteredContacts = contacts.filter(c => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.email.toLowerCase().includes(search.toLowerCase())
    if (!matchSearch) return false

    if (filterTab === 'ACTIVE') return c.order_count > 0
    if (filterTab === 'HIGH_SPEND') return c.total_spent >= 1000
    return true
  })

  const selectedList = contacts.filter(c => selectedIds.has(c.id) && c.phone)

  return (
    <div className="space-y-8 max-w-7xl mx-auto relative pb-16">
      {/* Decorative Ambient Lighting */}
      <div className="pointer-events-none absolute -top-12 -left-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute top-64 -right-12 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />

      {/* Top Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-slate-900/90 via-slate-800/80 to-slate-900/90 border border-slate-700/60 p-6 shadow-2xl backdrop-blur-md overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
                <MessageSquare className="w-5 h-5" />
              </div>
              <span>WhatsApp Seasonal Offers & Broadcast Hub</span>
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Select seasonal festival promotions (Pongal, Diwali, Weekend Flash), target customer mobile contacts,
              and trigger personalized WhatsApp messages or export instant broadcast lists.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={exportContactsCSV}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold transition active:scale-95 shadow-sm"
              title="Download formatted customer CSV / Excel for WhatsApp broadcast"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export WhatsApp (CSV / Excel)</span>
            </button>
            <button
              onClick={loadContacts}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
              title="Refresh contact telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Campaign Selector & Message Composer + Live WhatsApp Phone Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Campaign Preset Selector & Customizer */}
        <div className="lg:col-span-7 rounded-3xl bg-slate-900/80 border border-slate-700/70 p-6 space-y-5 shadow-xl backdrop-blur-sm">
          <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" />
                <span>Step 1: Pick Season or Festival Campaign Preset</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Choose a curated Tamil & English festival template or customize your offer
              </p>
            </div>
            <Link
              href="/admin/masters"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold transition"
            >
              <span>🌾 Season & Offering Masters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {presets.map(preset => {
              const isSelected = selectedPreset.id === preset.id
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-3 rounded-2xl text-left transition border flex flex-col justify-between ${
                    isSelected
                      ? 'bg-emerald-950/60 border-emerald-500/80 text-white shadow-md shadow-emerald-950/40 ring-1 ring-emerald-500/50'
                      : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <span>{preset.title}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] mt-2 text-slate-400">
                    <span className="font-mono bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                      Code: <strong className="text-emerald-400">{preset.coupon}</strong>
                    </span>
                    <span className="text-amber-400 font-bold">{preset.discount}</span>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Variables Quick Bar */}
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Coupon Code</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={e => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono font-bold focus:outline-none focus:border-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Discount Tag</label>
                <input
                  type="text"
                  value={discountVal}
                  onChange={e => setDiscountVal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold focus:outline-none focus:border-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Store Offer Link</label>
                <input
                  type="text"
                  value={targetLink}
                  onChange={e => setTargetLink(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-[11px] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-300">
                  Message Body (Tamil & English)
                </label>
                <span className="text-[10px] text-slate-400">
                  Supports <code className="text-emerald-400">{'{name}'}</code>, <code className="text-emerald-400">{'{coupon}'}</code>, <code className="text-emerald-400">{'{link}'}</code>
                </span>
              </div>
              <textarea
                rows={7}
                value={customMessage}
                onChange={e => setCustomMessage(e.target.value)}
                className="w-full p-3 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs leading-relaxed focus:outline-none focus:border-emerald-500 font-sans"
              />
            </div>
          </div>
        </div>

        {/* Right: Realistic WhatsApp Mobile Preview */}
        <div className="lg:col-span-5 rounded-3xl bg-slate-900/80 border border-slate-700/70 p-6 space-y-4 shadow-xl backdrop-blur-sm flex flex-col justify-between">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>Live Customer WhatsApp Preview</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Exact render customer sees on their mobile
              </p>
            </div>
            <button
              onClick={() => copyToClipboard(buildMessageForCustomer('Priya'))}
              className="flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 transition"
            >
              {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMsg ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>

          {/* WhatsApp Mobile Simulation Card */}
          <div className="rounded-2xl bg-[#0b141a] border border-slate-800 p-4 space-y-3 font-sans shadow-inner">
            {/* WhatsApp Top Bar */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800/80 text-white">
              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs text-white">
                KF
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-slate-100 flex items-center gap-1">
                  <span>Kovai Fresh Supermarket</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-slate-400">Official Store Broadcast</div>
              </div>
            </div>

            {/* Chat Bubble */}
            <div className="bg-[#005c4b] text-slate-100 p-3.5 rounded-2xl rounded-tl-xs text-xs whitespace-pre-wrap leading-relaxed shadow-md space-y-2">
              <div>{buildMessageForCustomer('Priya Dharshini')}</div>
              <div className="text-right text-[9px] text-emerald-200/80 font-mono flex items-center justify-end gap-1">
                <span>10:30 AM</span>
                <span>✓✓</span>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 text-center">
              💡 When you click <strong>"Send WhatsApp"</strong>, this personalized message is pre-typed into the customer chat tab instantly!
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="pt-2">
            <button
              onClick={() => {
                if (selectedList.length === 0) return
                setQueueCurrentIndex(0)
                setQueueModalOpen(true)
              }}
              disabled={selectedList.length === 0}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs py-3 rounded-2xl shadow-lg shadow-emerald-600/30 transition active:scale-98 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Launch WhatsApp Dispatcher ({selectedList.length} Contacts Selected)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* CUSTOMER CONTACT LIST & DIRECT DISPATCH TABLE                        */}
      {/* ==================================================================== */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-700/70 p-6 space-y-4 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Step 2: Customer Contact List ({contacts.length} Customers in Database)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Filter target recipients, check/uncheck contacts, and dispatch individual or batch messages
            </p>
          </div>

          {/* Search & Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-56">
              <input
                type="text"
                placeholder="Search name or phone..."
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
                onClick={() => setFilterTab('ACTIVE')}
                className={`px-3 py-1 rounded-lg transition ${
                  filterTab === 'ACTIVE' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Buyers (1+)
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

        {/* Selection Status Bar */}
        <div className="flex items-center justify-between bg-slate-800/60 p-3 rounded-2xl border border-slate-700/60 text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 font-bold text-emerald-400 hover:text-emerald-300"
            >
              {selectedIds.size === filteredContacts.length ? (
                <CheckSquare className="w-4 h-4" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>
                {selectedIds.size === filteredContacts.length ? 'Deselect All' : 'Select All Filtered'}
              </span>
            </button>
            <span className="text-slate-400 font-medium">
              • <strong className="text-white">{selectedIds.size}</strong> of {filteredContacts.length} selected
            </span>
          </div>

          {selectedList.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={exportContactsCSV}
                className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Selected ({selectedList.length})</span>
              </button>

              <button
                onClick={() => {
                  setQueueCurrentIndex(0)
                  setQueueModalOpen(true)
                }}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Dispatch Queue</span>
              </button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3 w-10">Select</th>
                <th className="py-2.5">Customer Name & City</th>
                <th className="py-2.5">WhatsApp Mobile</th>
                <th className="py-2.5 text-center">Orders</th>
                <th className="py-2.5 text-right">Lifetime Spend</th>
                <th className="py-2.5 text-right px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredContacts.map(contact => {
                const isChecked = selectedIds.has(contact.id)
                const hasValidPhone = Boolean(contact.phone && contact.phone !== 'N/A')
                return (
                  <tr
                    key={contact.id}
                    className={`hover:bg-slate-800/40 transition ${isChecked ? 'bg-emerald-500/5' : ''}`}
                  >
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(contact.id)}
                        disabled={!hasValidPhone}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 font-semibold text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                          {contact.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{contact.name}</span>
                            {contact.order_count >= 3 && (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-bold px-1.5 py-0.2 rounded">
                                VIP
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {contact.city} • {contact.email}
                          </div>
                          {contact.primary_address && contact.primary_address !== 'No address saved yet' && (
                            <div className="text-[10px] text-emerald-400/90 truncate max-w-[280px]" title={contact.primary_address}>
                              📍 {contact.primary_address}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 font-mono font-bold text-slate-200">
                      {hasValidPhone ? (
                        <div className="flex items-center gap-1 text-emerald-400">
                          <Phone className="w-3 h-3" />
                          <span>+91 {contact.phone.slice(-10)}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-[10px]">No phone number</span>
                      )}
                    </td>
                    <td className="py-3 text-center font-mono font-bold text-white">
                      {contact.order_count}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-emerald-400">
                      {formatINR(contact.total_spent)}
                    </td>
                    <td className="py-3 text-right px-4">
                      {hasValidPhone ? (
                        <button
                          onClick={() => openWhatsAppDirect(contact)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold transition shadow-sm shadow-emerald-600/20"
                          title="Open WhatsApp chat with prefilled seasonal offer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send WhatsApp</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500">Missing Phone</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* BATCH DISPATCH QUEUE RUNNER MODAL                                    */}
      {/* ==================================================================== */}
      {queueModalOpen && selectedList.length > 0 && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                  <Send className="w-3.5 h-3.5" />
                </div>
                <span>WhatsApp Dispatcher Queue</span>
              </h3>
              <button
                onClick={() => setQueueModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                <span>Contact {queueCurrentIndex + 1} of {selectedList.length}</span>
                <span className="text-emerald-400 font-mono">
                  {Math.round(((queueCurrentIndex + 1) / selectedList.length) * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                  style={{ width: `${((queueCurrentIndex + 1) / selectedList.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Current Target Contact Card */}
            {selectedList[queueCurrentIndex] && (
              <div className="p-4 rounded-2xl bg-slate-800 border border-slate-700 space-y-2">
                <div className="text-base font-black text-white">
                  {selectedList[queueCurrentIndex].name}
                </div>
                <div className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>+91 {selectedList[queueCurrentIndex].phone.slice(-10)}</span>
                  <span className="text-slate-400">• {selectedList[queueCurrentIndex].city}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Orders: {selectedList[queueCurrentIndex].order_count} • Spent: {formatINR(selectedList[queueCurrentIndex].total_spent)}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <button
                onClick={() => {
                  const current = selectedList[queueCurrentIndex]
                  if (current) {
                    openWhatsAppDirect(current)
                    if (queueCurrentIndex < selectedList.length - 1) {
                      setQueueCurrentIndex(queueCurrentIndex + 1)
                    }
                  }
                }}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition active:scale-98"
              >
                <Send className="w-4 h-4" />
                <span>Open WhatsApp & Advance to Next Contact</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={queueCurrentIndex === 0}
                  onClick={() => setQueueCurrentIndex(queueCurrentIndex - 1)}
                  className="text-slate-400 hover:text-white disabled:opacity-30"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  disabled={queueCurrentIndex >= selectedList.length - 1}
                  onClick={() => setQueueCurrentIndex(queueCurrentIndex + 1)}
                  className="text-slate-400 hover:text-white disabled:opacity-30"
                >
                  Skip Contact →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
