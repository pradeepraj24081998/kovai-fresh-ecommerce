'use client'

import React, { useEffect, useState } from 'react'
import { api, downloadFile } from '@/lib/api'
import { formatINR, formatDate } from '@/lib/utils'
import {
  Layers,
  Plus,
  Search,
  AlertTriangle,
  History,
  X,
  CheckCircle2,
  FileSpreadsheet,
  Loader2
} from 'lucide-react'

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<any[]>([])
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'STOCK' | 'LEDGER'>('STOCK')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Adjust Stock Modal
  const [showAdjustModal, setShowAdjustModal] = useState(false)
  const [adjustForm, setAdjustForm] = useState({
    product_id: '',
    quantity_change: 10,
    transaction_type: 'PURCHASE',
    reference_id: '',
    notes: '',
  })
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const dateTag = new Date().toISOString().slice(0, 10)
      const filename = `kovai_fresh_inventory_report_${dateTag}.csv`
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
      if (token) {
        const directUrl = `${apiBase}/reports/export/inventory/?token=${encodeURIComponent(token)}`
        const link = document.createElement('a')
        link.href = directUrl
        link.setAttribute('download', filename)
        document.body.appendChild(link)
        link.click()
        setTimeout(() => link.remove(), 1000)
      } else {
        await downloadFile('/reports/export/inventory/', filename)
      }
    } catch (err: any) {
      alert(err.message || "Failed to export inventory spreadsheet. Please verify you are logged in as Admin.")
    } finally {
      setIsExporting(false)
    }
  }

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [prodsRes, ledgerRes] = await Promise.all([
        api.get<any>('/catalog/products/'),
        api.get<any>('/inventory/ledger/'),
      ])
      const prods = prodsRes.results || prodsRes || []
      setProducts(prods)
      setLedgerEntries(ledgerRes.results || ledgerRes || [])
      if (prods.length > 0 && !adjustForm.product_id) {
        setAdjustForm(prev => ({ ...prev, product_id: prods[0].id }))
      }
    } catch (err) {
      console.error("Failed to load inventory:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingAdjust(true)
    try {
      await api.post('/inventory/adjust/', adjustForm)
      setShowAdjustModal(false)
      loadData()
      alert("Inventory adjusted and recorded into ledger successfully!")
    } catch (err: any) {
      alert(err.message || 'Failed to adjust stock')
    } finally {
      setIsSubmittingAdjust(false)
    }
  }

  const filteredProducts = products.filter(
    p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">
            Double-Entry Inventory Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable audit trail of purchases, sales, damages, and batch expiration
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAdjustModal(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Stock Adjustment / Inward</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs font-bold px-4 py-2.5 rounded-xl transition disabled:opacity-50"
            title="Export stock and valuation in CSV / Excel format"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            )}
            <span>{isExporting ? 'Exporting...' : 'Export (CSV / Excel)'}</span>
          </button>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('STOCK')}
          className={`text-xs font-bold px-4 py-2 rounded-xl transition ${
            activeTab === 'STOCK'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Product Stock Levels ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('LEDGER')}
          className={`text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
            activeTab === 'LEDGER'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Ledger Feed ({ledgerEntries.length})</span>
        </button>
      </div>

      {activeTab === 'STOCK' ? (
        /* Stock Levels Table */
        <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 overflow-hidden space-y-4 p-4">
          <div className="relative max-w-sm">
            <input
              type="text"
              placeholder="Filter by product name or SKU..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-300">
              <thead>
                <tr className="border-b border-slate-700 text-[10px] text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-2">SKU</th>
                  <th className="py-3">Product Name</th>
                  <th className="py-3">Category</th>
                  <th className="py-3 text-right">Selling Price</th>
                  <th className="py-3 text-center">Available Stock</th>
                  <th className="py-3 text-right">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredProducts.map((p) => {
                  const isOut = p.stock_quantity === 0
                  const isLow = p.stock_quantity <= (p.min_stock_level || 5)
                  return (
                    <tr key={p.id} className="hover:bg-slate-700/20">
                      <td className="py-3 px-2 font-mono text-slate-400 font-semibold">{p.sku}</td>
                      <td className="py-3 font-bold text-white">{p.name}</td>
                      <td className="py-3 text-slate-400">{p.category_name}</td>
                      <td className="py-3 text-right font-mono font-bold text-emerald-400">{formatINR(p.selling_price)}</td>
                      <td className="py-3 text-center font-mono font-bold text-base text-white">{p.stock_quantity}</td>
                      <td className="py-3 text-right">
                        {isOut ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                            Low Stock Alert ({p.stock_quantity})
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                            In Stock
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
      ) : (
        /* Audit Ledger Table */
        <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-300">
              <thead>
                <tr className="border-b border-slate-700 bg-slate-900/60 text-[10px] text-slate-400 uppercase tracking-wider">
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Product</th>
                  <th className="p-4">Type</th>
                  <th className="p-4 text-center">Delta</th>
                  <th className="p-4 text-center">Movement</th>
                  <th className="p-4">Reference / Audit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {ledgerEntries.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-700/20">
                    <td className="p-4 font-mono text-[11px] text-slate-400">{formatDate(l.created_at)}</td>
                    <td className="p-4 font-bold text-white">{l.product_name}</td>
                    <td className="p-4">
                      <span className="bg-slate-900 text-slate-300 px-2 py-0.5 rounded font-mono text-[10px] border border-slate-700">
                        {l.transaction_type}
                      </span>
                    </td>
                    <td className={`p-4 text-center font-mono font-bold text-sm ${l.quantity_change > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {l.quantity_change > 0 ? `+${l.quantity_change}` : l.quantity_change}
                    </td>
                    <td className="p-4 text-center font-mono text-slate-400">
                      {l.stock_before} → <strong className="text-white">{l.stock_after}</strong>
                    </td>
                    <td className="p-4 text-slate-400">
                      <div>{l.reference_id}</div>
                      {l.notes && <div className="text-[10px] text-slate-500 italic">{l.notes}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-white">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base">Adjust Inventory Stock</h3>
              <button onClick={() => setShowAdjustModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Select Product</label>
                <select
                  value={adjustForm.product_id}
                  onChange={e => setAdjustForm({ ...adjustForm, product_id: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:outline-none"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Current: {p.stock_quantity})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Adjustment Type</label>
                  <select
                    value={adjustForm.transaction_type}
                    onChange={e => setAdjustForm({ ...adjustForm, transaction_type: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:outline-none"
                  >
                    <option value="PURCHASE">Purchase Receipt (+)</option>
                    <option value="OPENING">Opening Stock (+)</option>
                    <option value="DAMAGE">Damaged Stock (-)</option>
                    <option value="EXPIRED">Expired Stock (-)</option>
                    <option value="ADJUSTMENT">Audit Adjustment (+/-)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Quantity Delta</label>
                  <input
                    type="number"
                    required
                    value={adjustForm.quantity_change}
                    onChange={e => setAdjustForm({ ...adjustForm, quantity_change: parseInt(e.target.value) || 0 })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Reference ID / PO Number</label>
                <input
                  type="text"
                  placeholder="e.g. PO-2026-991"
                  value={adjustForm.reference_id}
                  onChange={e => setAdjustForm({ ...adjustForm, reference_id: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Audit Notes</label>
                <textarea
                  rows={2}
                  placeholder="Reason for manual adjustment..."
                  value={adjustForm.notes}
                  onChange={e => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdjust}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {isSubmittingAdjust ? 'Recording...' : 'Commit Ledger Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
