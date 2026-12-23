'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Modal } from '@/components/ui/Modal'
import { useSearchStore } from '@/lib/store'
import { Search, ArrowRight, TrendingUp, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { formatINR } from '@/lib/utils'

const POPULAR_SEARCHES = [
  'Aashirvaad Atta',
  'Ponni Boiled Rice',
  'Toor Dal',
  'Fresh Tomatoes',
  'Amul Butter',
  'Nescafe Coffee',
  'Surf Excel',
  'Shallots (சின்ன வெங்காயம்)',
]

export const SearchModal: React.FC = () => {
  const { isOpen, closeSearch } = useSearchStore()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ products: any[]; categories: any[] }>({ products: [], categories: [] })
  const [isLoading, setIsLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setQuery('')
      setResults({ products: [], categories: [] })
    }
  }, [isOpen])

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults({ products: [], categories: [] })
      return
    }

    const timer = setTimeout(async () => {
      setIsLoading(true)
      try {
        const res = await fetch(`http://localhost:8000/api/v1/catalog/products/suggestions/?q=${encodeURIComponent(query)}`)
        if (res.ok) {
          const data = await res.json()
          setResults(data)
        }
      } catch (err) {
        // fallback
      } finally {
        setIsLoading(false)
      }
    }, 200)

    return () => clearTimeout(timer)
  }, [query])

  const handleProductClick = () => {
    closeSearch()
  }

  return (
    <Modal isOpen={isOpen} onClose={closeSearch} maxWidth="lg">
      <div className="space-y-4">
        {/* Search Input Bar */}
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search groceries, milk, vegetables, atta..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-2xl border-2 border-emerald-500/80 focus:border-emerald-600 focus:outline-none text-base font-medium shadow-xs"
          />
          <Search className="w-5 h-5 text-emerald-600 absolute left-3.5 top-4" />
        </div>

        {/* Dynamic results */}
        {query.length >= 2 ? (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {isLoading && (
              <div className="text-center py-6 text-slate-400 text-sm">Searching fresh items...</div>
            )}

            {results.products.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                  Matching Supermarket Items
                </div>
                {results.products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={handleProductClick}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                        {p.thumbnail_url ? (
                          <img src={p.thumbnail_url} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Sparkles className="w-5 h-5 text-emerald-600" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-800 line-clamp-1">{p.name}</div>
                        {p.tamil_name && (
                          <div className="text-xs text-slate-500">{p.tamil_name}</div>
                        )}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-emerald-700 shrink-0 ml-2">
                      {formatINR(p.selling_price)}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {results.categories.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                  Categories
                </div>
                <div className="flex flex-wrap gap-2">
                  {results.categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/products?category=${c.slug}`}
                      onClick={handleProductClick}
                      className="text-xs font-medium bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200/60 hover:bg-emerald-100 transition"
                    >
                      {c.name} {c.tamil_name && `(${c.tamil_name})`}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {!isLoading && results.products.length === 0 && results.categories.length === 0 && (
              <div className="text-center py-8">
                <div className="text-slate-500 font-medium">No grocery items found for &quot;{query}&quot;</div>
                <div className="text-xs text-slate-400 mt-1">Try searching for rice, oil, milk, tomatoes, or biscuits</div>
              </div>
            )}
          </div>
        ) : (
          /* Popular searches */
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
              <span>Trending Supermarket Searches</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {POPULAR_SEARCHES.map((item) => (
                <button
                  key={item}
                  onClick={() => setQuery(item.split(' (')[0])}
                  className="text-xs bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 text-slate-700 px-3 py-1.5 rounded-full border border-slate-200 transition"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
