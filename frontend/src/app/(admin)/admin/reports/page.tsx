'use client'

import React, { useState } from 'react'
import { FileSpreadsheet, Download, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { downloadFile } from '@/lib/api'

export default function AdminReportsPage() {
  const [downloading, setDownloading] = useState<'sales' | 'inventory' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleDownload = async (type: 'sales' | 'inventory') => {
    setError(null)
    setSuccess(null)
    setDownloading(type)

    const dateTag = new Date().toISOString().slice(0, 10)
    const endpoint = type === 'sales' ? '/reports/export/sales/' : '/reports/export/inventory/'
    const filename = type === 'sales' ? `kovai_fresh_sales_report_${dateTag}.csv` : `kovai_fresh_inventory_report_${dateTag}.csv`

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
      if (token) {
        const directUrl = `${apiBase}${endpoint}?token=${encodeURIComponent(token)}`
        const link = document.createElement('a')
        link.href = directUrl
        link.setAttribute('download', filename)
        document.body.appendChild(link)
        link.click()
        setTimeout(() => link.remove(), 1000)
      } else {
        await downloadFile(endpoint, filename)
      }
      setSuccess(`Successfully exported ${type === 'sales' ? 'Sales & Tax' : 'Inventory Valuation'} Report (CSV / Excel)!`)
      setTimeout(() => setSuccess(null), 4000)
    } catch (err: any) {
      setError(err.message || `Failed to download ${type} report. Please ensure you are logged in as an Admin.`)
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white">
          Retail Reports & Audit Exports
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Generate GST-compliant tax audit spreadsheets and inventory valuation reports in CSV / Excel format
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sales Report Card */}
        <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 p-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-950 text-emerald-400 flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Sales & Tax Report</h3>
              <span className="text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                CSV / EXCEL
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Complete transaction log with order numbers, customer details, CGST/SGST tax breakdown, discounts, and payment methods.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDownload('sales')}
            disabled={downloading !== null}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold px-5 py-3 rounded-xl transition shadow-md shadow-emerald-600/20 disabled:opacity-50"
          >
            {downloading === 'sales' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Spreadsheet...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export Sales (CSV / Excel)</span>
              </>
            )}
          </button>
        </div>

        {/* Inventory Report Card */}
        <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 p-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-950 text-blue-400 flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Inventory Valuation & Stock Status</h3>
              <span className="text-[10px] font-extrabold bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">
                CSV / EXCEL
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Current stock valuation across all aisles, re-order trigger levels, out-of-stock indicators, and batch movement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDownload('inventory')}
            disabled={downloading !== null}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold px-5 py-3 rounded-xl transition shadow-md shadow-blue-600/20 disabled:opacity-50"
          >
            {downloading === 'inventory' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Spreadsheet...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export Inventory (CSV / Excel)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
