'use client'

import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { StoreSettings } from '@/lib/types'
import { Settings, Save, CheckCircle2 } from 'lucide-react'

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState(false)

  useEffect(() => {
    api.get<any>('/settings/store/')
      .then(res => setSettings(res))
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSuccessMsg(false)
    try {
      await api.put('/settings/store/', settings)
      setSuccessMsg(true)
      setTimeout(() => setSuccessMsg(false), 3000)
    } catch (err: any) {
      alert(err.message || 'Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  if (!settings) {
    return <div className="p-8 text-center text-slate-400 text-xs">Loading store settings...</div>
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white">
          Commercial Store Configuration
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Configure branding, legal GSTIN & FSSAI licenses, delivery fee thresholds, and currency
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-3xl bg-slate-800/60 border border-slate-700/60 p-6 space-y-6 text-white shadow-xs">
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Store settings saved successfully!</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Store Name</label>
            <input
              type="text"
              required
              value={settings.store_name}
              onChange={e => setSettings({ ...settings, store_name: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Tagline</label>
            <input
              type="text"
              value={settings.tagline}
              onChange={e => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Customer Care Phone</label>
            <input
              type="text"
              required
              value={settings.support_phone}
              onChange={e => setSettings({ ...settings, support_phone: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Support Email</label>
            <input
              type="email"
              required
              value={settings.support_email}
              onChange={e => setSettings({ ...settings, support_email: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">GSTIN Number</label>
            <input
              type="text"
              required
              value={settings.gstin}
              onChange={e => setSettings({ ...settings, gstin: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">FSSAI License Number</label>
            <input
              type="text"
              required
              value={settings.fssai_license}
              onChange={e => setSettings({ ...settings, fssai_license: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-700/60 pt-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Delivery Charge (₹)</label>
            <input
              type="number"
              step="0.01"
              required
              value={settings.delivery_charge}
              onChange={e => setSettings({ ...settings, delivery_charge: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Free Delivery Threshold (₹)</label>
            <input
              type="number"
              step="0.01"
              required
              value={settings.free_delivery_threshold}
              onChange={e => setSettings({ ...settings, free_delivery_threshold: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Min. Order Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              required
              value={settings.min_order_amount}
              onChange={e => setSettings({ ...settings, min_order_amount: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-3 rounded-xl transition shadow-md disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
