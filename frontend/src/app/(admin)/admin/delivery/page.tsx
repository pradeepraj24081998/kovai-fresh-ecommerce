'use client'

import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Truck, Clock, CheckCircle2, AlertCircle } from 'lucide-react'

export default function AdminDeliveryPage() {
  const [slots, setSlots] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get<any>('/delivery/slots/'),
      api.get<any>('/delivery/executives/'),
    ])
      .then(([sRes, dRes]) => {
        setSlots(sRes.results || sRes || [])
        setDrivers(dRes.results || dRes || [])
      })
      .finally(() => setIsLoading(false))
  }, [])

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white">
          Delivery Fleet & Operating Slots
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Configure time windows, order caps per slot, and active delivery partners
        </p>
      </div>

      {/* Slots Section */}
      <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-700">
          <Clock className="w-5 h-5 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">Configured Store Delivery Slots ({slots.length})</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {slots.map((s, idx) => (
            <div key={s?.id || idx} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{s?.name || 'Delivery Slot'}</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded">
                  {s?.is_active !== false ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-300">
                {s?.start_time || s?.startTime || '08:00'} - {s?.end_time || s?.endTime || '20:00'}
              </div>
              <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-1.5 flex justify-between">
                <span>Capacity:</span>
                <strong className="text-white font-mono">{s?.max_orders_per_day || 30} orders/day</strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fleet Roster */}
      <div className="rounded-3xl bg-slate-800/60 border border-slate-700/60 p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-700">
          <Truck className="w-5 h-5 text-blue-400" />
          <h2 className="text-sm font-bold text-white">Delivery Executive Fleet ({drivers.length})</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {drivers.map((d) => (
            <div key={d.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-white">{d.name}</div>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded">
                  ★ {d.rating}
                </span>
              </div>
              <div className="text-xs text-slate-400">
                {d.vehicle_type} • <span className="font-mono text-slate-300">{d.vehicle_number}</span>
              </div>
              <div className="text-xs font-mono text-slate-500">Ph: {d.phone}</div>
              <div className="text-[11px] text-emerald-400 font-semibold border-t border-slate-800 pt-1.5 flex justify-between">
                <span>Completed Orders:</span>
                <span className="font-mono text-white">{d.total_completed_orders}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
