'use client'

import React, { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { Product, Category, Brand } from '@/lib/types'
import { ProductCard } from '@/components/customer/ProductCard'
import { formatINR } from '@/lib/utils'
import { Filter, SlidersHorizontal, ArrowUpDown, X, Check, ShoppingBag } from 'lucide-react'

function ProductsContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const selectedCategory = searchParams.get('category') || ''
  const selectedBrand = searchParams.get('brand') || ''
  const searchQuery = searchParams.get('q') || ''
  const isBestSeller = searchParams.get('best_seller') === 'true'
  const isTodayDeal = searchParams.get('today_deal') === 'true'

  const [products, setProducts] = useState<Product[]>([])
  const [totalCount, setTotalCount] = useState<number>(0)
  const [page, setPage] = useState<number>(1)
  const [hasMore, setHasMore] = useState<boolean>(false)
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filter states
  const [minPrice, setMinPrice] = useState<string>('')
  const [maxPrice, setMaxPrice] = useState<string>('')
  const [minDiscount, setMinDiscount] = useState<number>(0)
  const [inStockOnly, setInStockOnly] = useState<boolean>(false)
  const [ordering, setOrdering] = useState<string>('-created_at')
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)

  useEffect(() => {
    // Load categories & brands for filters
    api.get<any>('/catalog/categories/').then(res => setCategories(res.results || res || []))
    api.get<any>('/catalog/brands/').then(res => setBrands(res.results || res || []))
  }, [])

  const buildParams = (pageNum: number) => {
    const params: Record<string, any> = {
      ordering,
      page: pageNum,
    }
    if (selectedCategory) params['category__slug'] = selectedCategory
    if (selectedBrand) params['brand__slug'] = selectedBrand
    if (searchQuery) params['search'] = searchQuery
    if (isBestSeller) params['is_best_seller'] = 'true'
    if (isTodayDeal) params['is_today_deal'] = 'true'
    if (minPrice) params['min_price'] = minPrice
    if (maxPrice) params['max_price'] = maxPrice
    if (minDiscount > 0) params['min_discount'] = minDiscount
    if (inStockOnly) params['in_stock'] = 'true'
    return params
  }

  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true)
      setPage(1)
      try {
        const res = await api.get<any>('/catalog/products/', { params: buildParams(1) })
        const items = res.results || res || []
        setProducts(items)
        setTotalCount(typeof res.count === 'number' ? res.count : items.length)
        setHasMore(Boolean(res.next))
      } catch (err) {
        console.error("Failed to load products:", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadProducts()
  }, [selectedCategory, selectedBrand, searchQuery, isBestSeller, isTodayDeal, minPrice, maxPrice, minDiscount, inStockOnly, ordering])

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return
    const nextPage = page + 1
    setIsLoadingMore(true)
    try {
      const res = await api.get<any>('/catalog/products/', { params: buildParams(nextPage) })
      const items = res.results || res || []
      setProducts((prev) => [...prev, ...items])
      setPage(nextPage)
      setTotalCount(typeof res.count === 'number' ? res.count : totalCount)
      setHasMore(Boolean(res.next))
    } catch (err) {
      console.error("Failed to load more products:", err)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleCategorySelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (slug === selectedCategory) {
      params.delete('category')
    } else {
      params.set('category', slug)
    }
    router.push(`/products?${params.toString()}`)
  }

  const handleBrandSelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (slug === selectedBrand) {
      params.delete('brand')
    } else {
      params.set('brand', slug)
    }
    router.push(`/products?${params.toString()}`)
  }

  const clearAllFilters = () => {
    setMinPrice('')
    setMaxPrice('')
    setMinDiscount(0)
    setInStockOnly(false)
    router.push('/products')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {selectedCategory ? categories.find(c => c.slug === selectedCategory)?.name || 'Category' : 'Supermarket Catalog'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Showing {products.length} fresh supermarket products
          </p>
        </div>

        {/* Sort & Mobile Filter Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold"
          >
            <Filter className="w-4 h-4 text-emerald-600" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={ordering}
              onChange={(e) => setOrdering(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="-created_at">Newest First</option>
              <option value="selling_price">Price: Low to High</option>
              <option value="-selling_price">Price: High to Low</option>
              <option value="-discount_percentage">Biggest Discount</option>
              <option value="-rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-emerald-600" />
                <span>Filters</span>
              </h3>
              <button
                onClick={clearAllFilters}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Reset All
              </button>
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                Categories
              </h4>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {categories.map((c) => {
                  const isChecked = selectedCategory === c.slug
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleCategorySelect(c.slug)}
                      className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg flex items-center justify-between transition ${
                        isChecked ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      {isChecked && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Brands */}
            {brands.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Brands
                </h4>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                  {brands.map((b) => {
                    const isChecked = selectedBrand === b.slug
                    return (
                      <button
                        key={b.id}
                        onClick={() => handleBrandSelect(b.slug)}
                        className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg flex items-center justify-between transition ${
                          isChecked ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{b.name}</span>
                        {isChecked && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Price Range */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Price (₹)
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Discount Filter */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Discount
              </h4>
              <div className="space-y-1 text-xs text-slate-600">
                {[10, 20, 30].map((d) => (
                  <label key={d} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="discount"
                      checked={minDiscount === d}
                      onChange={() => setMinDiscount(minDiscount === d ? 0 : d)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{d}% and above</span>
                  </label>
                ))}
              </div>
            </div>

            {/* In Stock Only */}
            <div className="pt-3 border-t border-slate-100">
              <label className="flex items-center justify-between cursor-pointer text-xs font-medium text-slate-700">
                <span>In-Stock Only</span>
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                />
              </label>
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <main className="lg:col-span-9">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="rounded-2xl bg-white p-3 border border-slate-200 animate-pulse space-y-3">
                  <div className="aspect-square bg-slate-200 rounded-xl" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-6 bg-slate-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No matching products</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                We couldn&apos;t find any grocery items matching your selected filters. Try broadening your filter criteria.
              </p>
              <button
                onClick={clearAllFilters}
                className="mt-4 bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-emerald-700 transition"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing <strong className="text-slate-800">{products.length}</strong> of{' '}
                  <strong className="text-slate-800">{totalCount || products.length}</strong> products
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-60"
                  >
                    {isLoadingMore
                      ? 'Loading more...'
                      : `Load More Products (${totalCount - products.length} remaining)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Loading catalog...</div>}>
      <ProductsContent />
    </Suspense>
  )
}
