'use client'

import React, { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { useLocationStore } from '@/lib/store'
import { MapPin, Navigation, CheckCircle2, Zap, Loader2, AlertCircle } from 'lucide-react'

const POPULAR_ZONES = [
  { city: 'Coimbatore', pincode: '641012', zone: 'Gandhipuram / Cross Cut', eta: '25 mins' },
  { city: 'Coimbatore', pincode: '641004', zone: 'Peelamedu / PSG Tech', eta: '30 mins' },
  { city: 'Coimbatore', pincode: '641002', zone: 'RS Puram / DB Road', eta: '20 mins' },
  { city: 'Coimbatore', pincode: '641035', zone: 'Saravanampatti / IT Corridor', eta: '35 mins' },
  { city: 'Chennai', pincode: '600001', zone: 'George Town / Central', eta: '30 mins' },
  { city: 'Chennai', pincode: '600028', zone: 'Mylapore / Santhome', eta: '25 mins' },
  { city: 'Chennai', pincode: '600096', zone: 'OMR Perungudi / Sholinganallur', eta: '30 mins' },
]

export const LocationModal: React.FC = () => {
  const { isModalOpen, closeLocationModal, setLocation, city, pincode } = useLocationStore()
  const [searchInput, setSearchInput] = useState('')
  const [isDetecting, setIsDetecting] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)

  const filtered = POPULAR_ZONES.filter(
    z => z.city.toLowerCase().includes(searchInput.toLowerCase()) ||
         z.zone.toLowerCase().includes(searchInput.toLowerCase()) ||
         z.pincode.includes(searchInput)
  )

  const handleSelect = (z: typeof POPULAR_ZONES[0]) => {
    setLocation(z.city, z.pincode, z.zone)
    closeLocationModal()
  }

  const handleDetectGPS = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser')
      return
    }

    setIsDetecting(true)
    setGpsError(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 4000)

          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`,
            { signal: controller.signal, headers: { 'Accept': 'application/json' } }
          )
          clearTimeout(timeoutId)

          if (res.ok) {
            const data = await res.json()
            const addr = data.address || {}
            const detectedCity = addr.city || addr.town || addr.district || addr.state_district || 'Coimbatore'
            const detectedPincode = addr.postcode || '641002'
            const detectedZone = addr.suburb || addr.neighbourhood || addr.road || `${detectedCity} (Live GPS)`

            setLocation(detectedCity, detectedPincode, detectedZone)
            setIsDetecting(false)
            closeLocationModal()
            return
          }
        } catch {
          // Fallback if reverse geocoding is unreachable
        }

        setLocation('Coimbatore', '641002', `Live GPS (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E)`)
        setIsDetecting(false)
        closeLocationModal()
      },
      (err) => {
        setIsDetecting(false)
        if (err.code === 1) { // PERMISSION_DENIED
          setGpsError('Location permission was denied. Please allow location in your browser or select a delivery hub below.')
        } else {
          setGpsError('Could not detect location. Please select your delivery zone below.')
        }
      },
      { timeout: 8000, enableHighAccuracy: true }
    )
  }

  return (
    <Modal isOpen={isModalOpen} onClose={closeLocationModal} title="Select Delivery Location">
      <div className="space-y-4">
        <p className="text-xs text-slate-500">
          Choose your delivery address or pincode to check stock availability and delivery slots in your area.
        </p>

        {/* GPS Button */}
        <button
          type="button"
          onClick={handleDetectGPS}
          disabled={isDetecting}
          className="w-full flex items-center justify-between p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 transition text-sm font-medium disabled:opacity-60"
        >
          <div className="flex items-center gap-2.5">
            {isDetecting ? (
              <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4 text-emerald-600 animate-pulse" />
            )}
            <span>{isDetecting ? 'Detecting your live GPS coordinates...' : 'Detect Current GPS Location'}</span>
          </div>
          <span className="text-xs font-semibold bg-emerald-600 text-white px-2.5 py-1 rounded-md">
            {isDetecting ? 'Locating...' : 'Detect'}
          </span>
        </button>

        {gpsError && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{gpsError}</span>
          </div>
        )}

        {/* Search input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search city, area or 6-digit pincode..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
        </div>

        {/* Areas list */}
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
            Supermarket Delivery Hubs
          </div>
          {filtered.map((z) => {
            const isCurrent = z.pincode === pincode
            return (
              <button
                key={z.pincode + z.zone}
                onClick={() => handleSelect(z)}
                className={`w-full text-left p-2.5 rounded-xl flex items-center justify-between transition text-sm ${
                  isCurrent
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold'
                    : 'hover:bg-slate-50 border border-transparent text-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span>{z.zone}</span>
                    {isCurrent && <CheckCircle2 className="w-4 h-4 text-emerald-600 inline shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500">
                    {z.city} - <span className="font-mono text-slate-600">{z.pincode}</span>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-[11px] font-medium bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md border border-amber-200/60 shrink-0">
                  <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                  {z.eta}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
