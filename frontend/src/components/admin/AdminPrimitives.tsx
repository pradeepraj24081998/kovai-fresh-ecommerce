'use client'

import React from 'react'
import { cn } from '@/lib/utils'

/* Reusable light-SaaS Admin UI primitives (Stripe / Linear / Shopify Admin quality) */

export function AdminCard({
  children,
  className,
  interactive = false,
}: {
  children: React.ReactNode
  className?: string
  interactive?: boolean
}) {
  return (
    <div
      className={cn(
        'bg-white border border-[#E6EAF0] rounded-[14px] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_1px_3px_rgba(15,23,42,0.03)]',
        interactive &&
          'transition-all duration-200 ease-out hover:shadow-[0_6px_18px_rgba(15,23,42,0.07)] hover:border-[#D5DCE6] hover:-translate-y-0.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const BADGE_STYLES: Record<BadgeTone, { wrap: string; dot: string }> = {
  success: { wrap: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]', dot: 'bg-[#10B981]' },
  warning: { wrap: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#F59E0B]' },
  danger: { wrap: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#EF4444]' },
  info: { wrap: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]', dot: 'bg-[#3B82F6]' },
  neutral: { wrap: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]', dot: 'bg-[#94A3B8]' },
}

export function AdminBadge({
  children,
  tone = 'neutral',
  dot = true,
  className,
}: {
  children: React.ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}) {
  const style = BADGE_STYLES[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap',
        style.wrap,
        className,
      )}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', style.dot)} />}
      {children}
    </span>
  )
}

export function AdminSkeleton({ className }: { className?: string }) {
  return <div className={cn('kf-skeleton', className)} aria-hidden="true" />
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-12 h-12 rounded-2xl bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="text-xs text-[#64748B] mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
