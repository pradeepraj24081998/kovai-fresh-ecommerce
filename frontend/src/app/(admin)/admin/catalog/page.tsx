'use client'

import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatINR, downloadCSV } from '@/lib/utils'
import { Package, Plus, Search, CheckCircle2, XCircle, X, Loader2, AlertCircle, Zap, Clock, Sparkles, Edit3, Download } from 'lucide-react'

export default function AdminCatalogPage() {
  const [products, setProducts] = useState<any[]>([])
  const [totalCount, setTotalCount] = useState<number>(0)
  const [summary, setSummary] = useState({ total: 0, flash_deals: 0, low_stock: 0, drafts: 0 })
  const [page, setPage] = useState<number>(1)
  const [pageSize, setPageSize] = useState<number>(10)
  const [ordering, setOrdering] = useState<string>('-created_at')
  const [hasNext, setHasNext] = useState<boolean>(false)
  const [hasPrev, setHasPrev] = useState<boolean>(false)
  const [categories, setCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notifyMsg, setNotifyMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Edit Product Modal State
  const [editProductModal, setEditProductModal] = useState<any | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    tamil_name: '',
    sku: '',
    category: '',
    brand: '',
    unit: 'kg',
    weight_or_volume: '1 kg',
    mrp: 100,
    selling_price: 85,
    stock_quantity: 50,
    gst_percentage: 5.0,
    thumbnail_url: '',
    short_description: '',
    is_active: true,
    is_featured: false,
    is_today_deal: false,
  })
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false)

  // Flash Deal Modal State
  const [flashModalProduct, setFlashModalProduct] = useState<any | null>(null)
  const [flashForm, setFlashForm] = useState({
    is_flash_deal: true,
    flash_deal_end: '',
    selling_price: 0,
  })
  const [isUpdatingFlash, setIsUpdatingFlash] = useState(false)
  const [activeTab, setActiveTab] = useState<'ALL' | 'FLASH' | 'LOW_STOCK' | 'DRAFTS'>('ALL')

  const [productForm, setProductForm] = useState({
    name: '',
    tamil_name: '',
    sku: '',
    category: '',
    brand: '',
    unit: 'kg',
    weight_or_volume: '1 kg',
    mrp: 100,
    selling_price: 85,
    stock_quantity: 50,
    gst_percentage: 5.00,
    thumbnail_url: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&auto=format&fit=crop&q=80',
    short_description: 'Fresh farm supermarket grocery item',
    is_active: true,
    is_featured: false,
    is_today_deal: false,
    is_flash_deal: false,
    flash_deal_end: '',
  })

  const loadMeta = async () => {
    try {
      const [catsRes, brandsRes, summaryRes] = await Promise.all([
        api.get<any>('/catalog/categories/'),
        api.get<any>('/catalog/brands/'),
        api.get<any>('/catalog/products/summary/'),
      ])
      const catsList = catsRes.results || catsRes || []
      const brandsList = brandsRes.results || brandsRes || []
      setCategories(catsList)
      setBrands(brandsList)
      if (summaryRes && typeof summaryRes.total === 'number') {
        setSummary(summaryRes)
      }
      if (catsList.length > 0 && !productForm.category) {
        setProductForm(prev => ({ ...prev, category: catsList[0].id }))
      }
    } catch (err: any) {
      console.error("Failed to load catalog meta:", err)
    }
  }

  const loadProducts = async () => {
    setIsLoading(true)
    try {
      const params: Record<string, any> = {
        page,
        page_size: pageSize,
        ordering,
      }
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
      if (activeTab === 'FLASH') params.is_flash_deal = 'true'
      if (activeTab === 'LOW_STOCK') params.low_stock = 'true'
      if (activeTab === 'DRAFTS') params.is_active = 'false'

      const res = await api.get<any>('/catalog/products/', { params })
      const items = res.results || (Array.isArray(res) ? res : [])
      setProducts(items)
      setTotalCount(typeof res.count === 'number' ? res.count : items.length)
      setHasNext(Boolean(res.next))
      setHasPrev(Boolean(res.previous))
    } catch (err: any) {
      console.error("Failed to load catalog:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const loadData = async () => {
    await Promise.all([loadMeta(), loadProducts()])
  }

  // Debounce search input (300ms) and reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    loadMeta()
  }, [])

  useEffect(() => {
    loadProducts()
  }, [page, pageSize, ordering, debouncedSearch, activeTab])

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setNotifyMsg({ text, type })
    setTimeout(() => setNotifyMsg(null), 4000)
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload: any = {
        name: productForm.name,
        tamil_name: productForm.tamil_name,
        sku: productForm.sku || `SKU-${Date.now().toString().slice(-6)}`,
        category: productForm.category,
        unit: productForm.unit,
        weight_or_volume: productForm.weight_or_volume,
        mrp: Number(productForm.mrp),
        selling_price: Number(productForm.selling_price),
        stock_quantity: Number(productForm.stock_quantity),
        gst_percentage: Number(productForm.gst_percentage),
        thumbnail_url: productForm.thumbnail_url,
        short_description: productForm.short_description,
        is_active: productForm.is_active,
        is_featured: productForm.is_featured,
        is_today_deal: productForm.is_today_deal,
        is_flash_deal: productForm.is_flash_deal,
        flash_deal_end: productForm.flash_deal_end ? new Date(productForm.flash_deal_end).toISOString() : null,
      }
      if (productForm.brand) {
        payload.brand = productForm.brand
      }

      await api.post('/catalog/products/', payload)
      notify(`Product "${productForm.name}" created successfully!`)
      setShowAddModal(false)
      setProductForm(prev => ({
        ...prev,
        name: '',
        tamil_name: '',
        sku: '',
        mrp: 100,
        selling_price: 85,
        stock_quantity: 50,
        is_flash_deal: false,
        flash_deal_end: '',
      }))
      loadData()
    } catch (err: any) {
      notify(err.message || 'Failed to create product', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const openEditModal = (p: any) => {
    setEditProductModal(p)
    setEditForm({
      name: p.name || '',
      tamil_name: p.tamil_name || '',
      sku: p.sku || '',
      category: p.category || (categories[0]?.id ?? ''),
      brand: p.brand || '',
      unit: p.unit || 'kg',
      weight_or_volume: p.weight_or_volume || '1 kg',
      mrp: Number(p.mrp) || 0,
      selling_price: Number(p.selling_price) || 0,
      stock_quantity: Number(p.stock_quantity) || 0,
      gst_percentage: Number(p.gst_percentage) || 5.0,
      thumbnail_url: p.thumbnail_url || p.primary_image || '',
      short_description: p.short_description || '',
      is_active: p.is_active ?? true,
      is_featured: p.is_featured ?? false,
      is_today_deal: p.is_today_deal ?? false,
    })
  }

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editProductModal) return
    setIsUpdatingProduct(true)
    try {
      const payload: any = {
        name: editForm.name,
        tamil_name: editForm.tamil_name,
        sku: editForm.sku,
        category: editForm.category,
        unit: editForm.unit,
        weight_or_volume: editForm.weight_or_volume,
        mrp: Number(editForm.mrp),
        selling_price: Number(editForm.selling_price),
        stock_quantity: Number(editForm.stock_quantity),
        gst_percentage: Number(editForm.gst_percentage),
        thumbnail_url: editForm.thumbnail_url,
        short_description: editForm.short_description,
        is_active: editForm.is_active,
        is_featured: editForm.is_featured,
        is_today_deal: editForm.is_today_deal,
      }
      if (editForm.brand) {
        payload.brand = editForm.brand
      }

      await api.patch(`/catalog/products/${editProductModal.slug}/`, payload)
      notify(`Product "${editForm.name}" updated successfully!`)
      setEditProductModal(null)
      loadData()
    } catch (err: any) {
      notify(err.message || 'Failed to update product', 'error')
    } finally {
      setIsUpdatingProduct(false)
    }
  }

  const setFlashPreset = (hours: number) => {
    const d = new Date(Date.now() + hours * 3600 * 1000)
    const tzOffset = d.getTimezoneOffset() * 60000
    const localISOTime = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
    setFlashForm(prev => ({ ...prev, flash_deal_end: localISOTime }))
  }

  const setFlashPresetTonight = () => {
    const d = new Date()
    d.setHours(23, 59, 0, 0)
    const tzOffset = d.getTimezoneOffset() * 60000
    const localISOTime = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
    setFlashForm(prev => ({ ...prev, flash_deal_end: localISOTime }))
  }

  const openFlashModal = (product: any) => {
    setFlashModalProduct(product)
    let defaultEnd = ''
    if (product.flash_deal_end) {
      try {
        const d = new Date(product.flash_deal_end)
        const tzOffset = d.getTimezoneOffset() * 60000
        defaultEnd = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
      } catch (e) {}
    } else {
      const d = new Date(Date.now() + 12 * 3600 * 1000)
      const tzOffset = d.getTimezoneOffset() * 60000
      defaultEnd = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
    }

    setFlashForm({
      is_flash_deal: product.is_flash_deal ?? true,
      flash_deal_end: defaultEnd,
      selling_price: Number(product.selling_price),
    })
  }

  const handleSaveFlashDeal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!flashModalProduct) return
    setIsUpdatingFlash(true)
    try {
      const payload: any = {
        is_flash_deal: flashForm.is_flash_deal,
        flash_deal_end: flashForm.flash_deal_end ? new Date(flashForm.flash_deal_end).toISOString() : null,
        selling_price: Number(flashForm.selling_price),
      }
      await api.post(`/catalog/products/${flashModalProduct.slug}/flash-deal/`, payload)
      notify(`Flash deal & countdown timer updated for "${flashModalProduct.name}"!`)
      setFlashModalProduct(null)
      loadData()
    } catch (err: any) {
      notify(err.message || 'Failed to update flash deal', 'error')
    } finally {
      setIsUpdatingFlash(false)
    }
  }

  const handleQuickToggleFlash = async (product: any) => {
    try {
      const newStatus = !product.is_flash_deal
      const payload: any = {
        is_flash_deal: newStatus,
      }
      if (newStatus && !product.flash_deal_end) {
        payload.flash_deal_end = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
      }
      await api.post(`/catalog/products/${product.slug}/flash-deal/`, payload)
      notify(newStatus ? `⚡ "${product.name}" added to Flash Deals!` : `Removed "${product.name}" from Flash Deals.`)
      loadData()
    } catch (err: any) {
      notify(err.message || 'Failed to toggle flash deal', 'error')
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endRow = Math.min(page * pageSize, totalCount)
  const filtered = products

  const handleExportCatalog = () => {
    if (products.length === 0) return
    const headers = [
      'SKU / Code',
      'Product Name (English)',
      'Tamil Name (தமிழ் பெயர்)',
      'Category',
      'Brand',
      'Unit',
      'Weight / Volume',
      'MRP (INR)',
      'Selling Price (INR)',
      'Discount (%)',
      'Stock Quantity',
      'GST (%)',
      'Is Active',
      'Is Flash Deal',
      'Flash Deal Expiry'
    ]
    const rows = products.map(p => {
      const discountPct = p.mrp > 0 ? Math.round(((p.mrp - p.selling_price) / p.mrp) * 100) : 0
      return [
        p.sku,
        p.name,
        p.tamil_name || '',
        p.category?.name || '',
        p.brand?.name || 'In-House Fresh',
        p.unit,
        p.weight_or_volume,
        p.mrp,
        p.selling_price,
        `${discountPct}%`,
        p.stock_quantity,
        `${p.gst_percentage || 0}%`,
        p.is_active ? 'Yes' : 'No',
        p.is_flash_deal ? 'Yes' : 'No',
        p.flash_deal_end || 'N/A'
      ]
    })
    const dateTag = new Date().toISOString().slice(0, 10)
    downloadCSV(`kovaifresh_product_catalog_${dateTag}.csv`, headers, rows)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">
            Product Catalog & Pricing
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage SKUs, barcodes, variants, MRP, and GST percentages
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Export Catalog CSV / Excel */}
          <button
            onClick={handleExportCatalog}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold transition active:scale-95 shadow-sm whitespace-nowrap"
            title="Download product catalog ledger in CSV / Excel format"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Catalog (CSV / Excel)</span>
          </button>

          <div className="relative w-full sm:w-56">
            <input
              type="text"
              placeholder="Search products or SKU..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <select
            value={ordering}
            onChange={e => { setOrdering(e.target.value); setPage(1) }}
            className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            title="Sort products (server-side)"
          >
            <option value="-created_at">Sort: Newest</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="-name">Sort: Name (Z–A)</option>
            <option value="selling_price">Sort: Price (Low → High)</option>
            <option value="-selling_price">Sort: Price (High → Low)</option>
            <option value="stock_quantity">Sort: Stock (Low → High)</option>
            <option value="-stock_quantity">Sort: Stock (High → Low)</option>
            <option value="-discount_percentage">Sort: Biggest Discount</option>
          </select>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md shadow-emerald-600/20 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {notifyMsg && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
          notifyMsg.type === 'success'
            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
        }`}>
          {notifyMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notifyMsg.text}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => { setActiveTab('ALL'); setPage(1) }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'ALL'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60'
          }`}
        >
          <span>All Products</span>
          <span className="text-[10px] opacity-75">({summary.total})</span>
        </button>
        <button
          onClick={() => { setActiveTab('FLASH'); setPage(1) }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'FLASH'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'bg-slate-800/80 text-slate-400 hover:text-amber-400 border border-slate-700/60'
          }`}
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>Flash Deals & Timer</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-900/60">
            {summary.flash_deals}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('LOW_STOCK'); setPage(1) }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'LOW_STOCK'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-slate-800/80 text-slate-400 hover:text-rose-400 border border-slate-700/60'
          }`}
        >
          <span>Low Stock</span>
          <span className="text-[10px] opacity-75">({summary.low_stock})</span>
        </button>
        <button
          onClick={() => { setActiveTab('DRAFTS'); setPage(1) }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'DRAFTS'
              ? 'bg-slate-600 text-white shadow-md'
              : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60'
          }`}
        >
          <span>Inactive / Drafts</span>
          <span className="text-[10px] opacity-75">({summary.drafts})</span>
        </button>
      </div>

      {/* Catalog Table */}
      <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="p-4">SKU / Barcode</th>
                <th className="p-4">Product Name</th>
                <th className="p-4">Category</th>
                <th className="p-4 text-right">MRP</th>
                <th className="p-4 text-right">Selling Price</th>
                <th className="p-4 text-center">GST %</th>
                <th className="p-4 text-center">Stock</th>
                <th className="p-4">⚡ Flash Deal & Timer</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {isLoading ? (
                <tr><td colSpan={10} className="p-12 text-center text-slate-400">Loading catalog...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={10} className="p-12 text-center text-slate-400">No products match this filter.</td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-700/20">
                    <td className="p-4 font-mono">
                      <div className="font-bold text-white">{p.sku}</div>
                      <div className="text-[10px] text-slate-500">{p.barcode || '—'}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-white line-clamp-1">{p.name}</div>
                      {p.tamil_name && <div className="text-[10px] text-slate-400">{p.tamil_name}</div>}
                    </td>
                    <td className="p-4 text-slate-400">{p.category_name}</td>
                    <td className="p-4 text-right font-mono text-slate-400 line-through">{formatINR(p.mrp)}</td>
                    <td className="p-4 text-right font-mono font-bold text-emerald-400">{formatINR(p.selling_price)}</td>
                    <td className="p-4 text-center font-mono">{p.gst_percentage}%</td>
                    <td className="p-4 text-center font-mono font-bold text-white">{p.stock_quantity}</td>
                    <td className="p-4">
                      {p.is_flash_deal ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 bg-amber-500/15 border border-amber-500/40 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-md">
                            <Zap className="w-3 h-3 fill-amber-400" />
                            <span>⚡ Flash Deal Active</span>
                          </span>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                            {p.flash_deal_end ? (
                              <span>Ends: {new Date(p.flash_deal_end).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            ) : (
                              <span className="text-amber-300 font-semibold">No expiry set</span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Regular catalog</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {p.is_active ? (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                          Active
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-900 px-2 py-0.5 rounded">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(p)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:text-white hover:border-emerald-500/50 hover:bg-slate-700/60 transition flex items-center gap-1 shadow-xs"
                          title="Edit Product Details"
                        >
                          <Edit3 className="w-3 h-3 text-emerald-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => openFlashModal(p)}
                          className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition flex items-center gap-1 whitespace-nowrap shadow-xs ${
                            p.is_flash_deal
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-500/50 hover:text-amber-400'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          <span>{p.is_flash_deal ? 'Timer' : 'Flash'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-700 bg-slate-900/50 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-white">{startRow}–{endRow}</strong> of{' '}
              <strong className="text-white">{totalCount}</strong>
            </span>
            <select
              value={pageSize}
              onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}
              className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={!hasPrev || isLoading}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Prev
            </button>
            <span className="font-mono px-2">
              Page <strong className="text-white">{page}</strong> / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={!hasNext || isLoading}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-xl shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-400" />
                <span>Add New Supermarket SKU</span>
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Product Name (English) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Organic Brown Basmati Rice"
                    value={productForm.name}
                    onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Tamil Name</label>
                  <input
                    type="text"
                    placeholder="e.g. கைக்குத்தல் பாசுமதி அரிசி"
                    value={productForm.tamil_name}
                    onChange={e => setProductForm({ ...productForm, tamil_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RICE-BAS-002"
                    value={productForm.sku}
                    onChange={e => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Category *</label>
                  <select
                    required
                    value={productForm.category}
                    onChange={e => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Unit Type</label>
                  <select
                    value={productForm.unit}
                    onChange={e => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="g">Gram (g)</option>
                    <option value="l">Litre (l)</option>
                    <option value="ml">Millilitre (ml)</option>
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="pack">Pack</option>
                    <option value="bunch">Bunch</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Weight / Volume</label>
                  <input
                    type="text"
                    placeholder="1 kg, 500 g"
                    value={productForm.weight_or_volume}
                    onChange={e => setProductForm({ ...productForm, weight_or_volume: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Brand (Optional)</label>
                  <select
                    value={productForm.brand}
                    onChange={e => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">No Brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">MRP (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={productForm.mrp}
                    onChange={e => setProductForm({ ...productForm, mrp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={productForm.selling_price}
                    onChange={e => setProductForm({ ...productForm, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.stock_quantity}
                    onChange={e => setProductForm({ ...productForm, stock_quantity: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">GST %</label>
                  <input
                    type="number"
                    value={productForm.gst_percentage}
                    onChange={e => setProductForm({ ...productForm, gst_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Image URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={productForm.thumbnail_url}
                  onChange={e => setProductForm({ ...productForm, thumbnail_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={productForm.is_featured}
                    onChange={e => setProductForm({ ...productForm, is_featured: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={productForm.is_today_deal}
                    onChange={e => setProductForm({ ...productForm, is_today_deal: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Today's Deal</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={productForm.is_flash_deal}
                    onChange={e => setProductForm({
                      ...productForm,
                      is_flash_deal: e.target.checked,
                      flash_deal_end: e.target.checked && !productForm.flash_deal_end
                        ? new Date(Date.now() + 24 * 3600 * 1000 - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16)
                        : productForm.flash_deal_end
                    })}
                    className="rounded text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 fill-amber-400" />
                    <span>Flash Deal</span>
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={e => setProductForm({ ...productForm, is_active: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Active</span>
                </label>
              </div>

              {/* Flash Deal End Time (Conditional) */}
              {productForm.is_flash_deal && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <Clock className="w-4 h-4" />
                    <span>Flash Deal Countdown Timer End Date & Time *</span>
                  </div>
                  <input
                    type="datetime-local"
                    required={productForm.is_flash_deal}
                    value={productForm.flash_deal_end}
                    onChange={e => setProductForm({ ...productForm, flash_deal_end: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-amber-500/40 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { label: '+2h', hours: 2 },
                      { label: '+6h', hours: 6 },
                      { label: '+12h', hours: 12 },
                      { label: '+24h', hours: 24 },
                    ].map(p => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          const d = new Date(Date.now() + p.hours * 3600 * 1000)
                          const tz = d.getTimezoneOffset() * 60000
                          setProductForm({ ...productForm, flash_deal_end: new Date(d.getTime() - tz).toISOString().slice(0, 16) })
                        }}
                        className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-[10px] font-mono border border-slate-700"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating SKU...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Configure Flash Deal & Timer Modal */}
      {flashModalProduct && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Zap className="w-4 h-4 fill-amber-400" />
                </div>
                <span>Configure Flash Deal & Countdown Timer</span>
              </h3>
              <button
                onClick={() => setFlashModalProduct(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60 flex items-center gap-3">
              <img
                src={flashModalProduct.primary_image || flashModalProduct.thumbnail_url || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200'}
                alt={flashModalProduct.name}
                className="w-12 h-12 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1 text-xs">
                <div className="font-bold text-white truncate">{flashModalProduct.name}</div>
                <div className="text-slate-400 font-mono text-[10px]">
                  SKU: {flashModalProduct.sku} • MRP: {formatINR(flashModalProduct.mrp)}
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveFlashDeal} className="space-y-4 text-xs">
              {/* Flash Deal Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800 border border-slate-700">
                <div>
                  <div className="font-bold text-white">Storefront Flash Deal Status</div>
                  <div className="text-[11px] text-slate-400">Display with live timer and orange badge on Homepage</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flashForm.is_flash_deal}
                    onChange={e => setFlashForm({ ...flashForm, is_flash_deal: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {/* Special Flash Deal Offer Price */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Flash Deal Selling Price (₹) *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    value={flashForm.selling_price}
                    onChange={e => setFlashForm({ ...flashForm, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono font-bold focus:outline-none focus:border-amber-500 text-sm"
                  />
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">
                    MRP: <span className="line-through">{formatINR(flashModalProduct.mrp)}</span>
                  </div>
                </div>
              </div>

              {/* Expiry Date & Time */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-300 font-semibold">
                    Countdown End Date & Time *
                  </label>
                  {flashForm.flash_deal_end && (
                    <button
                      type="button"
                      onClick={() => setFlashForm({ ...flashForm, flash_deal_end: '' })}
                      className="text-[10px] text-rose-400 hover:underline"
                    >
                      Clear Timer
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  required={flashForm.is_flash_deal}
                  value={flashForm.flash_deal_end}
                  onChange={e => setFlashForm({ ...flashForm, flash_deal_end: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-500"
                />

                {/* Quick Presets */}
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1.5 uppercase font-bold tracking-wider">Quick Presets:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFlashPreset(2)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-slate-300 font-mono text-[11px] transition"
                    >
                      +2 Hours
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlashPreset(6)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-slate-300 font-mono text-[11px] transition"
                    >
                      +6 Hours
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlashPreset(12)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-slate-300 font-mono text-[11px] transition"
                    >
                      +12 Hours
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlashPreset(24)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-slate-300 font-mono text-[11px] transition"
                    >
                      +24 Hours
                    </button>
                    <button
                      type="button"
                      onClick={setFlashPresetTonight}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-slate-300 font-mono text-[11px] transition"
                    >
                      Tonight 11:59 PM
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setFlashModalProduct(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingFlash}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black disabled:opacity-50 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>{isUpdatingFlash ? 'Saving...' : 'Save Flash Deal & Timer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Product Modal */}
      {editProductModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-2xl shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <span>Edit Product: {editProductModal.name}</span>
              </h3>
              <button
                onClick={() => setEditProductModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Product Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Tamil Name (தமிழ் பெயர்)</label>
                  <input
                    type="text"
                    value={editForm.tamil_name}
                    onChange={e => setEditForm({ ...editForm, tamil_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">SKU / Code *</label>
                  <input
                    type="text"
                    required
                    value={editForm.sku}
                    onChange={e => setEditForm({ ...editForm, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Category *</label>
                  <select
                    value={editForm.category}
                    onChange={e => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Brand</label>
                  <select
                    value={editForm.brand}
                    onChange={e => setEditForm({ ...editForm, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">No Brand (Generic)</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Unit Type</label>
                  <select
                    value={editForm.unit}
                    onChange={e => setEditForm({ ...editForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="g">g (Gram)</option>
                    <option value="l">l (Litre)</option>
                    <option value="ml">ml (Millilitre)</option>
                    <option value="piece">piece (Piece)</option>
                    <option value="pack">pack (Pack)</option>
                    <option value="bunch">bunch (Bunch)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Weight / Volume</label>
                  <input
                    type="text"
                    value={editForm.weight_or_volume}
                    onChange={e => setEditForm({ ...editForm, weight_or_volume: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">MRP (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editForm.mrp}
                    onChange={e => setEditForm({ ...editForm, mrp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editForm.selling_price}
                    onChange={e => setEditForm({ ...editForm, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono font-bold text-emerald-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editForm.stock_quantity}
                    onChange={e => setEditForm({ ...editForm, stock_quantity: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">GST %</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.gst_percentage}
                    onChange={e => setEditForm({ ...editForm, gst_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Product Image URL</label>
                <div className="flex gap-2 items-center">
                  {editForm.thumbnail_url && (
                    <img
                      src={editForm.thumbnail_url}
                      alt="preview"
                      className="w-10 h-10 rounded-xl object-cover border border-slate-700 flex-shrink-0"
                    />
                  )}
                  <input
                    type="url"
                    value={editForm.thumbnail_url}
                    onChange={e => setEditForm({ ...editForm, thumbnail_url: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Short Description</label>
                <textarea
                  rows={2}
                  value={editForm.short_description}
                  onChange={e => setEditForm({ ...editForm, short_description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={editForm.is_featured}
                    onChange={e => setEditForm({ ...editForm, is_featured: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={editForm.is_today_deal}
                    onChange={e => setEditForm({ ...editForm, is_today_deal: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Today's Deal</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={editForm.is_active}
                    onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Active In Storefront</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditProductModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingProduct}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isUpdatingProduct ? 'Saving Updates...' : 'Update Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
