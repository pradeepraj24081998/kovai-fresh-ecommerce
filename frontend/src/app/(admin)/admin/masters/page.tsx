'use client'

import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatINR, downloadCSV } from '@/lib/utils'
import {
  Layers,
  Package,
  Truck,
  Tag,
  Clock,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Search,
  Sliders,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
  ShieldCheck,
  Percent,
  UserCheck,
  Calendar,
  Gift,
  Sparkles,
  Download
} from 'lucide-react'

type MasterTab = 'CATEGORIES' | 'BRANDS' | 'SEASONS' | 'OFFERINGS' | 'SLOTS' | 'FLEET' | 'COUPONS'

export default function AdminMastersPage() {
  const [activeTab, setActiveTab] = useState<MasterTab>('CATEGORIES')
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Master Data States
  const [categories, setCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])
  const [seasons, setSeasons] = useState<any[]>([])
  const [offerings, setOfferings] = useState<any[]>([])
  const [slots, setSlots] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [coupons, setCoupons] = useState<any[]>([])

  // Modal Open States
  const [modalType, setModalType] = useState<MasterTab | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form States
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    tamil_name: '',
    slug: '',
    parent: '',
    icon_name: 'ShoppingBag',
    is_featured: false,
    is_active: true,
  })

  const [brandForm, setBrandForm] = useState({
    name: '',
    slug: '',
    is_featured: false,
    is_active: true,
  })

  const [seasonForm, setSeasonForm] = useState({
    name: '',
    tamil_name: '',
    code: '',
    icon: '🌾',
    theme_color: '#10b981',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    description: '',
    display_order: 1,
    is_active: true,
  })

  const [offeringForm, setOfferingForm] = useState({
    season: '',
    title: '',
    tamil_title: '',
    coupon_code: '',
    discount_type: 'PERCENTAGE',
    discount_value: 20,
    discount_label: '20% OFF',
    min_order_value: 499,
    target_link: 'https://kovaifresh.com/products?today_deal=true',
    whatsapp_template: '',
    is_featured: false,
    is_active: true,
  })

  const [slotForm, setSlotForm] = useState({
    name: '',
    start_time: '07:00:00',
    end_time: '09:30:00',
    max_orders_per_day: 30,
    is_active: true,
    display_order: 1,
  })

  const [editingDriverId, setEditingDriverId] = useState<string | null>(null)
  const [driverForm, setDriverForm] = useState({
    name: '',
    phone: '',
    email: '',
    vehicle_type: 'Motorcycle',
    vehicle_number: '',
    is_available: true,
    is_active: true,
    password: '',
  })

  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'PERCENTAGE',
    discount_value: 20,
    min_order_value: 499,
    max_discount_amount: 100,
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    total_usage_limit: 500,
    per_user_limit: 1,
    is_active: true,
  })

  const loadAllMasters = async () => {
    setIsLoading(true)
    try {
      const [catsRes, brandsRes, slotsRes, driversRes, couponsRes, seasonsRes, offeringsRes] = await Promise.all([
        api.get<any>('/catalog/categories/'),
        api.get<any>('/catalog/brands/'),
        api.get<any>('/delivery/slots/'),
        api.get<any>('/delivery/executives/'),
        api.get<any>('/promotions/coupons/'),
        api.get<any>('/promotions/seasons/'),
        api.get<any>('/promotions/offerings/'),
      ])
      setCategories(Array.isArray(catsRes) ? catsRes : catsRes?.results || [])
      setBrands(Array.isArray(brandsRes) ? brandsRes : brandsRes?.results || [])
      setSlots(Array.isArray(slotsRes) ? slotsRes : slotsRes?.results || [])
      setDrivers(Array.isArray(driversRes) ? driversRes : driversRes?.results || [])
      setCoupons(Array.isArray(couponsRes) ? couponsRes : couponsRes?.results || [])
      const seasonsList = Array.isArray(seasonsRes) ? seasonsRes : seasonsRes?.results || []
      setSeasons(seasonsList)
      setOfferings(Array.isArray(offeringsRes) ? offeringsRes : offeringsRes?.results || [])
      if (seasonsList.length > 0 && !offeringForm.season) {
        setOfferingForm(prev => ({ ...prev, season: seasonsList[0].id }))
      }
    } catch (err: any) {
      console.error('Failed to load master records:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAllMasters()
  }, [])

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMessage({ text, type })
    setTimeout(() => setStatusMessage(null), 4000)
  }

  // --- Handlers for Category Master ---
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload: any = {
        name: categoryForm.name,
        tamil_name: categoryForm.tamil_name,
        slug: categoryForm.slug || categoryForm.name.toLowerCase().replace(/\s+/g, '-'),
        icon_name: categoryForm.icon_name,
        is_featured: categoryForm.is_featured,
        is_active: categoryForm.is_active,
      }
      if (categoryForm.parent) payload.parent = categoryForm.parent
      await api.post('/catalog/categories/', payload)
      notify(`Category "${categoryForm.name}" created successfully!`)
      setModalType(null)
      setCategoryForm({ name: '', tamil_name: '', slug: '', parent: '', icon_name: 'ShoppingBag', is_featured: false, is_active: true })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create category', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteCategory = async (slug: string, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"?`)) return
    try {
      await api.delete(`/catalog/categories/${slug}/`)
      notify(`Category "${name}" deleted.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete category', 'error')
    }
  }

  const handleToggleCategory = async (cat: any) => {
    try {
      await api.patch(`/catalog/categories/${cat.slug}/`, { is_active: !cat.is_active })
      notify(`Updated status for "${cat.name}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update category', 'error')
    }
  }

  // --- Handlers for Brand Master ---
  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        name: brandForm.name,
        slug: brandForm.slug || brandForm.name.toLowerCase().replace(/\s+/g, '-'),
        is_featured: brandForm.is_featured,
        is_active: brandForm.is_active,
      }
      await api.post('/catalog/brands/', payload)
      notify(`Brand "${brandForm.name}" registered!`)
      setModalType(null)
      setBrandForm({ name: '', slug: '', is_featured: false, is_active: true })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create brand', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteBrand = async (slug: string, name: string) => {
    if (!confirm(`Delete brand "${name}"?`)) return
    try {
      await api.delete(`/catalog/brands/${slug}/`)
      notify(`Brand "${name}" removed.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete brand', 'error')
    }
  }

  // --- Handlers for Delivery Slot Master ---
  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await api.post('/delivery/slots/', slotForm)
      notify(`Delivery slot "${slotForm.name}" created!`)
      setModalType(null)
      setSlotForm({ name: '', start_time: '07:00:00', end_time: '09:30:00', max_orders_per_day: 30, is_active: true, display_order: 1 })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create slot', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteSlot = async (id: string, name: string) => {
    if (!confirm(`Delete delivery slot "${name}"?`)) return
    try {
      await api.delete(`/delivery/slots/${id}/`)
      notify(`Slot "${name}" removed.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete slot', 'error')
    }
  }

  const handleToggleSlot = async (slot: any) => {
    try {
      await api.patch(`/delivery/slots/${slot.id}/`, { is_active: !slot.is_active })
      notify(`Updated slot "${slot.name}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update slot', 'error')
    }
  }

  // --- Handlers for Driver Master ---
  const resetDriverForm = () => {
    setEditingDriverId(null)
    setDriverForm({
      name: '',
      phone: '',
      email: '',
      vehicle_type: 'Motorcycle',
      vehicle_number: '',
      is_available: true,
      is_active: true,
      password: '',
    })
  }

  const handleOpenEditDriver = (driver: any) => {
    setEditingDriverId(driver.id)
    setDriverForm({
      name: driver.name || '',
      phone: driver.phone || '',
      email: driver.email || '',
      vehicle_type: driver.vehicle_type || 'Motorcycle',
      vehicle_number: driver.vehicle_number || '',
      is_available: driver.is_available !== false,
      is_active: driver.is_active !== false,
      password: '',
    })
    setModalType('FLEET')
  }

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload: any = {
        name: driverForm.name,
        phone: driverForm.phone,
        email: driverForm.email,
        vehicle_type: driverForm.vehicle_type,
        vehicle_number: driverForm.vehicle_number,
        is_available: driverForm.is_available,
        is_active: driverForm.is_active,
      }
      if (driverForm.password.trim()) {
        payload.password = driverForm.password.trim()
      }
      if (editingDriverId) {
        await api.patch(`/delivery/executives/${editingDriverId}/`, payload)
        notify(`Delivery partner "${driverForm.name}" updated!`)
      } else {
        await api.post('/delivery/executives/', payload)
        notify(`Delivery partner "${driverForm.name}" added to fleet!`)
      }
      setModalType(null)
      resetDriverForm()
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to save delivery driver', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteDriver = async (id: string, name: string) => {
    if (!confirm(`Remove delivery partner "${name}"?`)) return
    try {
      await api.delete(`/delivery/executives/${id}/`)
      notify(`Driver "${name}" removed.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to remove driver', 'error')
    }
  }

  const handleToggleDriver = async (driver: any) => {
    try {
      await api.patch(`/delivery/executives/${driver.id}/`, { is_available: !driver.is_available })
      notify(`Updated availability for "${driver.name}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update driver', 'error')
    }
  }

  // --- Handlers for Coupon Master ---
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await api.post('/promotions/coupons/', couponForm)
      notify(`Coupon code "${couponForm.code}" published!`)
      setModalType(null)
      setCouponForm({
        code: '',
        description: '',
        discount_type: 'PERCENTAGE',
        discount_value: 20,
        min_order_value: 499,
        max_discount_amount: 100,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        total_usage_limit: 500,
        per_user_limit: 1,
        is_active: true,
      })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create coupon', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteCoupon = async (code: string) => {
    if (!confirm(`Delete coupon "${code}"?`)) return
    try {
      await api.delete(`/promotions/coupons/${code}/`)
      notify(`Coupon "${code}" deleted.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete coupon', 'error')
    }
  }

  const handleToggleCoupon = async (c: any) => {
    try {
      await api.patch(`/promotions/coupons/${c.code}/`, { is_active: !c.is_active })
      notify(`Updated status for "${c.code}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update coupon', 'error')
    }
  }

  // --- Handlers for Season Master ---
  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        name: seasonForm.name,
        tamil_name: seasonForm.tamil_name,
        code: seasonForm.code.toUpperCase().replace(/\s+/g, '_') || `SEASON_${Date.now().toString().slice(-4)}`,
        icon: seasonForm.icon || '🌾',
        theme_color: seasonForm.theme_color,
        start_date: seasonForm.start_date || null,
        end_date: seasonForm.end_date || null,
        description: seasonForm.description,
        display_order: Number(seasonForm.display_order) || 1,
        is_active: seasonForm.is_active,
      }
      await api.post('/promotions/seasons/', payload)
      notify(`Season "${seasonForm.name}" registered!`)
      setModalType(null)
      setSeasonForm({
        name: '',
        tamil_name: '',
        code: '',
        icon: '🌾',
        theme_color: '#10b981',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
        description: '',
        display_order: 1,
        is_active: true,
      })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create season', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteSeason = async (id: string, name: string) => {
    if (!confirm(`Delete season "${name}"?`)) return
    try {
      await api.delete(`/promotions/seasons/${id}/`)
      notify(`Season "${name}" deleted.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete season', 'error')
    }
  }

  const handleToggleSeason = async (season: any) => {
    try {
      await api.patch(`/promotions/seasons/${season.id}/`, { is_active: !season.is_active })
      notify(`Updated status for season "${season.name}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update season', 'error')
    }
  }

  // --- Handlers for Offering Master ---
  const handleCreateOffering = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        season: offeringForm.season || null,
        title: offeringForm.title,
        tamil_title: offeringForm.tamil_title,
        coupon_code: offeringForm.coupon_code.toUpperCase().trim(),
        discount_type: offeringForm.discount_type,
        discount_value: Number(offeringForm.discount_value) || 0,
        discount_label: offeringForm.discount_label || `${offeringForm.discount_value}% OFF`,
        min_order_value: Number(offeringForm.min_order_value) || 0,
        target_link: offeringForm.target_link,
        whatsapp_template: offeringForm.whatsapp_template,
        is_featured: offeringForm.is_featured,
        is_active: offeringForm.is_active,
      }
      await api.post('/promotions/offerings/', payload)
      notify(`Offering "${offeringForm.title}" registered!`)
      setModalType(null)
      setOfferingForm({
        season: seasons[0]?.id || '',
        title: '',
        tamil_title: '',
        coupon_code: '',
        discount_type: 'PERCENTAGE',
        discount_value: 20,
        discount_label: '20% OFF',
        min_order_value: 499,
        target_link: 'https://kovaifresh.com/products?today_deal=true',
        whatsapp_template: '',
        is_featured: false,
        is_active: true,
      })
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to create offering', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteOffering = async (id: string, title: string) => {
    if (!confirm(`Delete offering "${title}"?`)) return
    try {
      await api.delete(`/promotions/offerings/${id}/`)
      notify(`Offering "${title}" deleted.`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to delete offering', 'error')
    }
  }

  const handleToggleOffering = async (offering: any) => {
    try {
      await api.patch(`/promotions/offerings/${offering.id}/`, { is_active: !offering.is_active })
      notify(`Updated status for "${offering.title}".`)
      loadAllMasters()
    } catch (err: any) {
      notify(err.message || 'Failed to update offering', 'error')
    }
  }

  const handleExportMaster = () => {
    const dateTag = new Date().toISOString().slice(0, 10)
    if (activeTab === 'SEASONS') {
      const headers = ['Season Name (English)', 'Tamil Name (தமிழ் பெயர்)', 'Season Code', 'Icon', 'Start Date', 'End Date', 'Display Order', 'Status']
      const rows = seasons.map(s => [s.name, s.tamil_name || '', s.code, s.icon || '', s.start_date || '', s.end_date || '', s.display_order, s.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_season_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'OFFERINGS') {
      const headers = ['Offering Title', 'Tamil Title', 'Season', 'Coupon Code', 'Discount Type', 'Discount', 'Min Order (INR)', 'Target Link', 'Status']
      const rows = offerings.map(o => [o.title, o.tamil_title || '', o.season?.name || 'All Seasons', o.coupon_code || '', o.discount_type, o.discount_label || `${o.discount_value}%`, o.min_order_value, o.target_link, o.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_offering_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'CATEGORIES') {
      const headers = ['Category Name', 'Tamil Name', 'Slug', 'Parent Category', 'Is Featured', 'Status']
      const rows = categories.map(c => [c.name, c.tamil_name || '', c.slug, c.parent?.name || 'Top-Level', c.is_featured ? 'Yes' : 'No', c.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_category_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'BRANDS') {
      const headers = ['Brand Name', 'Slug', 'Is Featured', 'Status']
      const rows = brands.map(b => [b.name, b.slug, b.is_featured ? 'Yes' : 'No', b.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_brand_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'COUPONS') {
      const headers = ['Coupon Code', 'Discount Type', 'Discount Value', 'Min Order Value', 'Max Discount', 'Valid From', 'Valid Until', 'Status']
      const rows = coupons.map(c => [c.code, c.discount_type, c.discount_value, c.min_order_value, c.max_discount || 'N/A', c.valid_from, c.valid_until, c.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_coupon_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'SLOTS') {
      const headers = ['Slot Name', 'Start Time', 'End Time', 'Max Orders Per Day', 'Status']
      const rows = slots.map(s => [s.name, s.start_time, s.end_time, s.max_orders_per_day, s.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_delivery_slots_master_${dateTag}.csv`, headers, rows)
    } else if (activeTab === 'FLEET') {
      const headers = ['Partner / Driver Name', 'Phone', 'Vehicle Type', 'Vehicle Number', 'Status']
      const rows = drivers.map(d => [d.user?.full_name || d.name, d.user?.phone || d.phone, d.vehicle_type, d.vehicle_number, d.is_active ? 'Active' : 'Inactive'])
      downloadCSV(`kovaifresh_fleet_driver_master_${dateTag}.csv`, headers, rows)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-emerald-400" />
            <span>Master Data Management (MDM)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Centrally configure categories, brands, seasonal festivals, promotional offerings, delivery slots, and coupons
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Export Master CSV / Excel */}
          <button
            onClick={handleExportMaster}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold transition active:scale-95 shadow-sm whitespace-nowrap"
            title="Download active master records in CSV / Excel format"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Master (CSV / Excel)</span>
          </button>

          <button
            onClick={() => {
              if (activeTab === 'FLEET') resetDriverForm()
              setModalType(activeTab)
            }}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md shadow-emerald-600/20 active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeTab === 'CATEGORIES' && 'Add Category'}
              {activeTab === 'BRANDS' && 'Add Brand'}
              {activeTab === 'SEASONS' && 'Add Season'}
              {activeTab === 'OFFERINGS' && 'Add Offering'}
              {activeTab === 'SLOTS' && 'Add Delivery Slot'}
              {activeTab === 'FLEET' && 'Add Delivery Partner'}
              {activeTab === 'COUPONS' && 'Create Coupon'}
            </span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-all ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Master Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('CATEGORIES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'CATEGORIES'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Category Master ({categories.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('BRANDS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'BRANDS'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Brand Master ({brands.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('SEASONS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'SEASONS'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4 text-emerald-400" />
          <span>Season Master ({seasons.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('OFFERINGS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'OFFERINGS'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Gift className="w-4 h-4 text-amber-400" />
          <span>Offering Master ({offerings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('SLOTS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'SLOTS'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Slot Master ({slots.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('FLEET')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'FLEET'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Fleet / Driver Master ({drivers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('COUPONS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'COUPONS'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800'
          }`}
        >
          <Percent className="w-4 h-4" />
          <span>Coupons & Promos ({coupons.length})</span>
        </button>
      </div>

      {/* Main Table Container */}
      <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-16 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
            <span>Loading master registry...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {/* 1. CATEGORIES TABLE */}
            {activeTab === 'CATEGORIES' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Category Name</th>
                    <th className="p-4">Tamil Name</th>
                    <th className="p-4">Slug</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-center">Featured</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {categories.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{c.name}</span>
                      </td>
                      <td className="p-4 text-slate-300 font-sans">{c.tamil_name || '—'}</td>
                      <td className="p-4 font-mono text-slate-400">{c.slug}</td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleCategory(c)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            c.is_active !== false
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {c.is_active !== false ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        {c.is_featured ? (
                          <span className="text-[10px] text-amber-400 font-bold bg-amber-950/60 px-2 py-0.5 rounded">Featured</span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteCategory(c.slug, c.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 2. BRANDS TABLE */}
            {activeTab === 'BRANDS' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Brand Name</th>
                    <th className="p-4">Slug</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-center">Featured</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {brands.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <Package className="w-3.5 h-3.5 text-blue-400" />
                        <span>{b.name}</span>
                      </td>
                      <td className="p-4 font-mono text-slate-400">{b.slug}</td>
                      <td className="p-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                          Active
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        {b.is_featured ? (
                          <span className="text-[10px] text-amber-400 font-bold bg-amber-950/60 px-2 py-0.5 rounded">Featured</span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteBrand(b.slug, b.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Brand"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 3. SEASONS MASTER TABLE */}
            {activeTab === 'SEASONS' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Season / Festival Name</th>
                    <th className="p-4">Tamil Name</th>
                    <th className="p-4 font-mono">Season Code</th>
                    <th className="p-4 text-center">Active Offerings</th>
                    <th className="p-4 text-center">Display Order</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {seasons.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <span className="text-base">{s.icon || '🌾'}</span>
                        <span>{s.name}</span>
                      </td>
                      <td className="p-4 text-slate-300 font-sans">{s.tamil_name || '—'}</td>
                      <td className="p-4 font-mono text-emerald-400 font-bold">{s.code}</td>
                      <td className="p-4 text-center font-mono">
                        <span className="bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full border border-slate-700 text-[11px]">
                          {s.offerings_count || 0} Offers
                        </span>
                      </td>
                      <td className="p-4 text-center font-mono text-slate-400">
                        #{s.display_order}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleSeason(s)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            s.is_active !== false
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {s.is_active !== false ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteSeason(s.id, s.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Season"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 4. OFFERINGS MASTER TABLE */}
            {activeTab === 'OFFERINGS' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Offering Title</th>
                    <th className="p-4">Season</th>
                    <th className="p-4">Coupon Code</th>
                    <th className="p-4 text-center">Discount</th>
                    <th className="p-4 text-center">Min Order</th>
                    <th className="p-4 text-center">WhatsApp Template</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {offerings.map((off) => (
                    <tr key={off.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <Gift className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <div>
                            <div className="text-white font-bold">{off.title}</div>
                            {off.tamil_title && (
                              <div className="text-[10px] text-slate-400 font-sans">{off.tamil_title}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-300 font-sans">
                        <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-[11px] font-bold text-emerald-400">
                          {off.season_icon} {off.season_name || 'General Offer'}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-amber-400">
                        {off.coupon_code}
                      </td>
                      <td className="p-4 text-center font-mono font-bold text-emerald-400">
                        {off.discount_label || `${off.discount_value}% OFF`}
                      </td>
                      <td className="p-4 text-center font-mono text-slate-300">
                        {formatINR(off.min_order_value)}
                      </td>
                      <td className="p-4 text-center">
                        {off.whatsapp_template ? (
                          <span
                            className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded truncate max-w-[150px] inline-block cursor-help"
                            title={off.whatsapp_template}
                          >
                            ✓ Customized
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[10px]">Default</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleOffering(off)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            off.is_active !== false
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {off.is_active !== false ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteOffering(off.id, off.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Offering"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 5. DELIVERY SLOTS TABLE */}
            {activeTab === 'SLOTS' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Slot Name</th>
                    <th className="p-4">Operating Window</th>
                    <th className="p-4 text-center">Max Orders/Day</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {slots.map((s, idx) => (
                    <tr key={s?.id || idx} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{s?.name || 'Slot'}</span>
                      </td>
                      <td className="p-4 font-mono text-slate-300">
                        {s?.start_time || s?.startTime || '07:00'} - {s?.end_time || s?.endTime || '09:00'}
                      </td>
                      <td className="p-4 text-center font-mono font-bold text-white">
                        {s?.max_orders_per_day || 30} orders
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleSlot(s)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            s?.is_active !== false
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {s?.is_active !== false ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteSlot(s?.id, s?.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Slot"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 4. FLEET TABLE */}
            {activeTab === 'FLEET' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Rider Name</th>
                    <th className="p-4">Contact Phone</th>
                    <th className="p-4">Vehicle Type & Reg #</th>
                    <th className="p-4 text-center">Completed Orders</th>
                    <th className="p-4 text-center">Rating</th>
                    <th className="p-4 text-center">Duty Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {drivers.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-900 text-blue-200 flex items-center justify-center font-bold text-[10px]">
                          {d.name?.[0] || 'R'}
                        </div>
                        <span>{d.name}</span>
                      </td>
                      <td className="p-4 font-mono text-slate-300">{d.phone || '—'}</td>
                      <td className="p-4">
                        <span className="text-white font-medium">{d.vehicle_type}</span>
                        <span className="block font-mono text-[10px] text-slate-400">{d.vehicle_number}</span>
                      </td>
                      <td className="p-4 text-center font-mono font-bold text-emerald-400">
                        {d.total_completed_orders || 0}
                      </td>
                      <td className="p-4 text-center font-bold text-amber-400">
                        ★ {d.rating || '5.0'}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleDriver(d)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            d.is_available
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {d.is_available ? 'On-Duty' : 'Off-Duty'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditDriver(d)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-700 transition"
                            title="Edit Driver"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDriver(d.id, d.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                            title="Remove Driver"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* 5. COUPONS TABLE */}
            {activeTab === 'COUPONS' && (
              <table className="w-full text-xs text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Coupon Code</th>
                    <th className="p-4">Type & Value</th>
                    <th className="p-4">Min Order</th>
                    <th className="p-4">Max Cap</th>
                    <th className="p-4 text-center">Times Used</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {coupons.map((cp) => (
                    <tr key={cp.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4">
                        <div className="font-mono font-bold text-amber-400 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-400" />
                          <span>{cp.code}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{cp.description}</div>
                      </td>
                      <td className="p-4 font-bold text-white">
                        {cp.discount_type === 'PERCENTAGE'
                          ? `${cp.discount_value}% OFF`
                          : formatINR(cp.discount_value)}
                      </td>
                      <td className="p-4 font-mono text-slate-300">{formatINR(cp.min_order_value)}</td>
                      <td className="p-4 font-mono text-slate-300">{formatINR(cp.max_discount_amount)}</td>
                      <td className="p-4 text-center font-mono font-bold text-white">
                        {cp.times_used || 0} / {cp.total_usage_limit || '∞'}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleCoupon(cp)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            cp.is_active
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {cp.is_active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteCoupon(cp.code)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
                          title="Delete Coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* ====================================================== */}
      {/* MODALS FOR MASTER CREATION                             */}
      {/* ====================================================== */}

      {/* 1. Add Category Modal */}
      {modalType === 'CATEGORIES' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Create New Category</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Category Name (English) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Snacks & Biscuits"
                  value={categoryForm.name}
                  onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Tamil Name</label>
                <input
                  type="text"
                  placeholder="e.g. தின்பண்டங்கள்"
                  value={categoryForm.tamil_name}
                  onChange={e => setCategoryForm({ ...categoryForm, tamil_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Slug (Optional)</label>
                <input
                  type="text"
                  placeholder="auto-generated from name"
                  value={categoryForm.slug}
                  onChange={e => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Parent Category (Optional)</label>
                <select
                  value={categoryForm.parent}
                  onChange={e => setCategoryForm({ ...categoryForm, parent: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">None (Top-Level Category)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={categoryForm.is_featured}
                    onChange={e => setCategoryForm({ ...categoryForm, is_featured: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Featured on Home</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={categoryForm.is_active}
                    onChange={e => setCategoryForm({ ...categoryForm, is_active: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add Brand Modal */}
      {modalType === 'BRANDS' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-400" />
                <span>Register New Brand</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBrand} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Brand Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Britannia, Tata, Fortune"
                  value={brandForm.name}
                  onChange={e => setBrandForm({ ...brandForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Slug (Optional)</label>
                <input
                  type="text"
                  placeholder="auto-generated from brand name"
                  value={brandForm.slug}
                  onChange={e => setBrandForm({ ...brandForm, slug: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={brandForm.is_featured}
                    onChange={e => setBrandForm({ ...brandForm, is_featured: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Featured Brand</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add Delivery Slot Modal */}
      {modalType === 'SLOTS' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Configure Delivery Time Slot</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Slot Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Afternoon Express"
                  value={slotForm.name}
                  onChange={e => setSlotForm({ ...slotForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Start Time (HH:MM:SS) *</label>
                  <input
                    type="text"
                    required
                    placeholder="14:00:00"
                    value={slotForm.start_time}
                    onChange={e => setSlotForm({ ...slotForm, start_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">End Time (HH:MM:SS) *</label>
                  <input
                    type="text"
                    required
                    placeholder="16:30:00"
                    value={slotForm.end_time}
                    onChange={e => setSlotForm({ ...slotForm, end_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Daily Order Cap *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={slotForm.max_orders_per_day}
                    onChange={e => setSlotForm({ ...slotForm, max_orders_per_day: parseInt(e.target.value) || 30 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Display Order</label>
                  <input
                    type="number"
                    value={slotForm.display_order}
                    onChange={e => setSlotForm({ ...slotForm, display_order: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Add Driver Modal */}
      {modalType === 'FLEET' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>{editingDriverId ? 'Edit Delivery Executive' : 'Onboard Delivery Executive'}</span>
              </h3>
              <button onClick={() => { setModalType(null); resetDriverForm() }} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDriver} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Rider Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={driverForm.name}
                  onChange={e => setDriverForm({ ...driverForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={driverForm.phone}
                    onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Email Address</label>
                  <input
                    type="email"
                    placeholder="driver@freshsupermarket.in"
                    value={driverForm.email}
                    onChange={e => setDriverForm({ ...driverForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Vehicle Type *</label>
                  <select
                    value={driverForm.vehicle_type}
                    onChange={e => setDriverForm({ ...driverForm, vehicle_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="EV Scooter">EV Scooter</option>
                    <option value="Three Wheeler">Three Wheeler</option>
                    <option value="Delivery Van">Delivery Van</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Vehicle Reg Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="TN-37-CZ-4491"
                    value={driverForm.vehicle_number}
                    onChange={e => setDriverForm({ ...driverForm, vehicle_number: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  {editingDriverId ? 'New Password (Optional, leave blank to keep)' : 'Password (Optional, default Driver@12345)'}
                </label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="Min 6 characters"
                  value={driverForm.password}
                  onChange={e => setDriverForm({ ...driverForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={driverForm.is_available}
                    onChange={e => setDriverForm({ ...driverForm, is_available: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>On-Duty (Available)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={driverForm.is_active}
                    onChange={e => setDriverForm({ ...driverForm, is_active: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Login Active</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => { setModalType(null); resetDriverForm() }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting
                    ? (editingDriverId ? 'Saving...' : 'Onboarding...')
                    : (editingDriverId ? 'Save Changes' : 'Onboard Partner')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Add Coupon Modal */}
      {modalType === 'COUPONS' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Percent className="w-4 h-4 text-amber-400" />
                <span>Publish Promotional Coupon</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Promo Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUPER100, DIWALI20"
                  value={couponForm.code}
                  onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase().trim() })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono uppercase focus:outline-none focus:border-amber-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Flat ₹100 off on fresh fruits & veggies"
                  value={couponForm.description}
                  onChange={e => setCouponForm({ ...couponForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Discount Type *</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={e => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Discount Value *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={couponForm.discount_value}
                    onChange={e => setCouponForm({ ...couponForm, discount_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Min Order Value (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={couponForm.min_order_value}
                    onChange={e => setCouponForm({ ...couponForm, min_order_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Max Cap (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={couponForm.max_discount_amount}
                    onChange={e => setCouponForm({ ...couponForm, max_discount_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Publishing...' : 'Publish Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add Season Modal */}
      {modalType === 'SEASONS' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>Register New Season / Festival</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSeason} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-slate-400 mb-1 font-semibold">Season Name (English) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pongal Mega Harvest"
                    value={seasonForm.name}
                    onChange={e => setSeasonForm({ ...seasonForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Icon / Emoji</label>
                  <input
                    type="text"
                    value={seasonForm.icon}
                    onChange={e => setSeasonForm({ ...seasonForm, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-center text-base focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Tamil Name (தமிழ் பெயர்)</label>
                <input
                  type="text"
                  placeholder="e.g. பொங்கல் அறுவடை திருவிழா"
                  value={seasonForm.tamil_name}
                  onChange={e => setSeasonForm({ ...seasonForm, tamil_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Season Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PONGAL_HARVEST"
                  value={seasonForm.code}
                  onChange={e => setSeasonForm({ ...seasonForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Start Date</label>
                  <input
                    type="date"
                    value={seasonForm.start_date}
                    onChange={e => setSeasonForm({ ...seasonForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">End Date</label>
                  <input
                    type="date"
                    value={seasonForm.end_date}
                    onChange={e => setSeasonForm({ ...seasonForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Description</label>
                <textarea
                  rows={2}
                  placeholder="Festival details, harvest highlights..."
                  value={seasonForm.description}
                  onChange={e => setSeasonForm({ ...seasonForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Register Season'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Offering Modal */}
      {modalType === 'OFFERINGS' && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <span>Configure Seasonal Offering & Promo</span>
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOffering} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Associated Season *</label>
                <select
                  value={offeringForm.season}
                  onChange={e => setOfferingForm({ ...offeringForm, season: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Select Season --</option>
                  {seasons.map(s => (
                    <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Offering Title (English) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Farm Produce Flat 20% OFF"
                    value={offeringForm.title}
                    onChange={e => setOfferingForm({ ...offeringForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Tamil Title</label>
                  <input
                    type="text"
                    placeholder="e.g. காய்கறிகள் 20% தள்ளுபடி"
                    value={offeringForm.tamil_title}
                    onChange={e => setOfferingForm({ ...offeringForm, tamil_title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="PONGAL20"
                    value={offeringForm.coupon_code}
                    onChange={e => setOfferingForm({ ...offeringForm, coupon_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Discount Type</label>
                  <select
                    value={offeringForm.discount_type}
                    onChange={e => setOfferingForm({ ...offeringForm, discount_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                    <option value="FREE_DELIVERY">Free Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Discount Value *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={offeringForm.discount_value}
                    onChange={e => setOfferingForm({ ...offeringForm, discount_value: parseFloat(e.target.value) || 0, discount_label: `${e.target.value}% OFF` })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Min Order Value (₹)</label>
                  <input
                    type="number"
                    value={offeringForm.min_order_value}
                    onChange={e => setOfferingForm({ ...offeringForm, min_order_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Target Shop URL</label>
                  <input
                    type="text"
                    value={offeringForm.target_link}
                    onChange={e => setOfferingForm({ ...offeringForm, target_link: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">WhatsApp Promo Message Template</label>
                <textarea
                  rows={3}
                  placeholder="Vanakkam {name}! Kovai Fresh festival offer... use code {coupon} for {discount}!"
                  value={offeringForm.whatsapp_template}
                  onChange={e => setOfferingForm({ ...offeringForm, whatsapp_template: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Register Offering'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
