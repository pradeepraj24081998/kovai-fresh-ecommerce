'use client'

import React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type IconTone =
  | 'emerald'
  | 'blue'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'slate'

const TONE_MAP: Record<IconTone, { fg: string; bg: string; ring: string; hoverFg: string }> = {
  emerald: {
    fg: 'text-[#059669]',
    bg: 'bg-[#ECFDF5]',
    ring: 'ring-[#A7F3D0]',
    hoverFg: 'group-hover:text-[#047857]',
  },
  blue: {
    fg: 'text-[#2563EB]',
    bg: 'bg-[#EFF6FF]',
    ring: 'ring-[#BFDBFE]',
    hoverFg: 'group-hover:text-[#1D4ED8]',
  },
  violet: {
    fg: 'text-[#7C3AED]',
    bg: 'bg-[#F5F3FF]',
    ring: 'ring-[#DDD6FE]',
    hoverFg: 'group-hover:text-[#6D28D9]',
  },
  amber: {
    fg: 'text-[#D97706]',
    bg: 'bg-[#FFFBEB]',
    ring: 'ring-[#FDE68A]',
    hoverFg: 'group-hover:text-[#B45309]',
  },
  rose: {
    fg: 'text-[#E11D48]',
    bg: 'bg-[#FFF1F2]',
    ring: 'ring-[#FECDD3]',
    hoverFg: 'group-hover:text-[#BE123C]',
  },
  teal: {
    fg: 'text-[#0891B2]',
    bg: 'bg-[#ECFEFF]',
    ring: 'ring-[#A5F3FC]',
    hoverFg: 'group-hover:text-[#0E7490]',
  },
  slate: {
    fg: 'text-[#64748B]',
    bg: 'bg-[#F1F5F9]',
    ring: 'ring-[#E2E8F0]',
    hoverFg: 'group-hover:text-[#334155]',
  },
}

export const TONE_HEX: Record<IconTone, { icon: string; bg: string; ring: string; accent: string }> = {
  emerald: { icon: '#059669', bg: '#ECFDF5', ring: '#A7F3D0', accent: '#10B981' },
  blue: { icon: '#2563EB', bg: '#EFF6FF', ring: '#BFDBFE', accent: '#3B82F6' },
  violet: { icon: '#7C3AED', bg: '#F5F3FF', ring: '#DDD6FE', accent: '#8B5CF6' },
  amber: { icon: '#D97706', bg: '#FFFBEB', ring: '#FDE68A', accent: '#F59E0B' },
  rose: { icon: '#E11D48', bg: '#FFF1F2', ring: '#FECDD3', accent: '#F43F5E' },
  teal: { icon: '#0891B2', bg: '#ECFEFF', ring: '#A5F3FC', accent: '#06B6D4' },
  slate: { icon: '#64748B', bg: '#F1F5F9', ring: '#E2E8F0', accent: '#94A3B8' },
}

export function IconChip({
  icon: Icon,
  tone = 'slate',
  size = 'md',
  className,
}: {
  icon: LucideIcon
  tone?: IconTone
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const style = TONE_MAP[tone]
  const boxClass =
    size === 'sm' ? 'w-8 h-8 rounded-[10px]' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl'
  const iconClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-[18px] h-[18px]'

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center ring-1 shrink-0 transition-transform duration-150 ease-out group-hover:scale-105 motion-reduce:transform-none',
        boxClass,
        style.bg,
        style.ring,
        className,
      )}
    >
      <Icon
        className={cn(iconClass, style.fg, style.hoverFg, 'transition-colors duration-150')}
        strokeWidth={1.75}
      />
    </span>
  )
}
