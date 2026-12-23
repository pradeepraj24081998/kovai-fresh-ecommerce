'use client'

import React, { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import type { IconTone } from '@/components/admin/IconChip'
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Truck,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
  Store,
  Sliders,
  MessageSquare,
  Users,
  Menu,
  X,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Building2,
  ChevronDown,
} from 'lucide-react'

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; tone: IconTone }>
}> = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, tone: 'emerald' },
      { href: '/admin/orders', label: 'Orders & Dispatch', icon: ShoppingBag, tone: 'blue' },
      { href: '/admin/customers', label: 'Customer Directory', icon: Users, tone: 'violet' },
    ],
  },
  {
    label: 'Merchandising',
    items: [
      { href: '/admin/catalog', label: 'Product Catalog', icon: Package, tone: 'teal' },
      { href: '/admin/inventory', label: 'Inventory Ledger', icon: Layers, tone: 'amber' },
      { href: '/admin/masters', label: 'Master Screens (MDM)', icon: Sliders, tone: 'slate' },
    ],
  },
  {
    label: 'Operations & Growth',
    items: [
      { href: '/admin/delivery', label: 'Delivery & Slots', icon: Truck, tone: 'teal' },
      { href: '/admin/whatsapp', label: 'WhatsApp Marketing', icon: MessageSquare, tone: 'emerald' },
      { href: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, tone: 'violet' },
      { href: '/admin/settings', label: 'Store Configuration', icon: Settings, tone: 'slate' },
    ],
  },
]

const NAV_TONE_CLASSES: Record<IconTone, { activeWrap: string; activeBar: string; activeIcon: string; hoverIcon: string }> = {
  emerald: { activeWrap: 'bg-[#ECFDF5] text-[#047857]', activeBar: 'bg-[#059669]', activeIcon: 'text-[#059669]', hoverIcon: 'group-hover:text-[#059669]' },
  blue: { activeWrap: 'bg-[#EFF6FF] text-[#1D4ED8]', activeBar: 'bg-[#2563EB]', activeIcon: 'text-[#2563EB]', hoverIcon: 'group-hover:text-[#2563EB]' },
  violet: { activeWrap: 'bg-[#F5F3FF] text-[#6D28D9]', activeBar: 'bg-[#7C3AED]', activeIcon: 'text-[#7C3AED]', hoverIcon: 'group-hover:text-[#7C3AED]' },
  amber: { activeWrap: 'bg-[#FFFBEB] text-[#B45309]', activeBar: 'bg-[#D97706]', activeIcon: 'text-[#D97706]', hoverIcon: 'group-hover:text-[#D97706]' },
  rose: { activeWrap: 'bg-[#FFF1F2] text-[#BE123C]', activeBar: 'bg-[#E11D48]', activeIcon: 'text-[#E11D48]', hoverIcon: 'group-hover:text-[#E11D48]' },
  teal: { activeWrap: 'bg-[#ECFEFF] text-[#0E7490]', activeBar: 'bg-[#0891B2]', activeIcon: 'text-[#0891B2]', hoverIcon: 'group-hover:text-[#0891B2]' },
  slate: { activeWrap: 'bg-[#F1F5F9] text-[#0F172A]', activeBar: 'bg-[#475569]', activeIcon: 'text-[#475569]', hoverIcon: 'group-hover:text-[#334155]' },
}

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout, initAuth } = useAuthStore()
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized'>('checking')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    initAuth()
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
    const storedUserStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null
    const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null

    if (!token) {
      setAuthState('unauthorized')
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`)
      return
    }

    // Role check: Only admin roles can access admin panel
    if (storedUser && storedUser.role === 'CUSTOMER') {
      setAuthState('unauthorized')
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`)
      return
    }

    setAuthState('authorized')
  }, [pathname, router, initAuth])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Ctrl/Cmd+K quick jump palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
      if (e.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40)
    } else {
      setSearchQuery('')
    }
  }, [searchOpen])

  if (authState === 'checking' || authState === 'unauthorized') {
    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#475569] flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-medium tracking-wide text-[#475569]">
          Verifying administrative permissions...
        </p>
      </div>
    )
  }

  const currentNav = ALL_NAV_ITEMS.find((i) => i.href === pathname)
  const filteredJump = ALL_NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase()),
  )
  const initials = (user?.first_name?.[0] || 'A').toUpperCase()

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full justify-between">
      <div className="flex flex-col min-h-0">
        {/* Brand header */}
        <div
          className={`h-16 px-4 border-b border-[#E6EAF0] flex items-center shrink-0 ${
            collapsed && !isMobile ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-white shadow-sm shrink-0">
              <Store className="w-[18px] h-[18px]" strokeWidth={2} />
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <span className="font-semibold text-[15px] text-[#0F172A] tracking-tight block leading-tight truncate">
                  KovaiFresh
                </span>
                <span className="block text-[10px] font-semibold text-[#059669] uppercase tracking-[0.1em]">
                  Admin SaaS
                </span>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {(!collapsed || isMobile) && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                const toneStyle = NAV_TONE_CLASSES[item.tone]
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`group relative flex items-center gap-3 rounded-[10px] text-[13.5px] transition-all duration-150 ${
                      collapsed && !isMobile ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                    } ${
                      isActive
                        ? `${toneStyle.activeWrap} font-semibold`
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] font-medium'
                    }`}
                  >
                    {isActive && (
                      <span
                        className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${toneStyle.activeBar}`}
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-all duration-150 group-hover:scale-105 motion-reduce:transform-none ${
                        isActive ? toneStyle.activeIcon : `text-[#64748B] ${toneStyle.hoverIcon}`
                      }`}
                      strokeWidth={1.75}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Footer: Store link + User */}
      <div className="p-3 border-t border-[#E6EAF0] space-y-2 shrink-0 bg-white">
        {(!collapsed || isMobile) && (
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-[10px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E6EAF0] text-xs font-medium text-[#334155] transition"
          >
            <span className="flex items-center gap-2 truncate">
              <Store className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span className="truncate">Customer Storefront</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          </Link>
        )}

        <div
          className={`flex items-center gap-2.5 p-2 rounded-[10px] ${
            collapsed && !isMobile ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0F172A] truncate">
                  {user?.first_name || 'Admin'}
                </div>
                <div className="text-[10px] text-[#64748B] truncate uppercase tracking-wide">
                  {(user?.role || 'SUPER_ADMIN').replace(/_/g, ' ')}
                </div>
              </div>
            )}
          </div>
          {(!collapsed || isMobile) && (
            <button
              onClick={() => {
                logout()
                router.push('/login')
              }}
              aria-label="Logout"
              title="Logout"
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="admin-shell min-h-screen bg-[#F6F8FA] text-[#0F172A] flex">
      {/* Desktop Sidebar (white, 260px, collapsible) */}
      <aside
        className={`hidden md:flex flex-col bg-white border-r border-[#E6EAF0] shrink-0 sticky top-0 h-screen transition-all duration-200 ease-out z-40 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[82vw] bg-white h-full shadow-2xl kf-animate-in">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Right Column: Sticky Topbar + Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Translucent Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-[#E6EAF0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-[10px] text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:flex p-2 rounded-[10px] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="w-[18px] h-[18px]" strokeWidth={1.75} />
              )}
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748B] min-w-0">
              <span className="font-medium">Admin</span>
              <span className="text-[#CBD5E1]">/</span>
              <span className="font-semibold text-[#0F172A] truncate">
                {currentNav?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          {/* Search trigger + Branch + Notifications + Profile */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-9 px-3 rounded-[10px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E6EAF0] text-xs text-[#64748B] transition min-w-[40px] sm:min-w-[200px] justify-between"
              aria-label="Quick search (Ctrl+K)"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="hidden sm:inline">Search modules...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-white border border-[#E2E8F0] rounded text-[#64748B]">
                ⌘K
              </kbd>
            </button>

            <div className="hidden lg:flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-white border border-[#E6EAF0] text-xs font-medium text-[#334155]">
              <Building2 className="w-3.5 h-3.5 text-[#059669]" />
              <span>Main Branch</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            </div>

            <Link
              href="/admin/orders"
              aria-label="Notifications and pending orders"
              className="relative p-2 rounded-[10px] text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition"
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#10B981] ring-2 ring-white" />
            </Link>

            <button
              onClick={() => {
                logout()
                router.push('/login')
              }}
              className="hidden sm:flex items-center gap-2 pl-1.5 pr-2.5 h-9 rounded-[10px] hover:bg-[#F1F5F9] transition"
              title="Sign out"
            >
              <div className="w-7 h-7 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center text-[11px] font-bold">
                {initials}
              </div>
              <span className="text-xs font-medium text-[#334155] max-w-[90px] truncate">
                {user?.first_name || 'Admin'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Admin Content */}
        <main className="admin-content flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          <div className="max-w-[1440px] mx-auto kf-animate-in">{children}</div>
        </main>
      </div>

      {/* Ctrl/Cmd+K Quick Jump Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#0F172A]/40 backdrop-blur-[2px]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-[#E6EAF0] shadow-[0_20px_50px_rgba(15,23,42,0.18)] overflow-hidden kf-animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E6EAF0]">
              <Search className="w-4 h-4 text-[#94A3B8]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module..."
                className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none bg-transparent"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#64748B]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filteredJump.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  No matching modules found.
                </div>
              ) : (
                filteredJump.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        router.push(item.href)
                        setSearchOpen(false)
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-left text-sm text-[#334155] hover:bg-[#ECFDF5] hover:text-[#047857] transition"
                    >
                      <Icon className="w-4 h-4 text-[#64748B]" strokeWidth={1.75} />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
