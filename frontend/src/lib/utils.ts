import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "₹0.00"
  const val = typeof amount === "string" ? parseFloat(amount) : amount
  if (isNaN(val)) return "₹0.00"
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val)
}

export function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return ""
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return dateStr
  }
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const sanitizeCell = (cell: string | number | boolean | null | undefined): string => {
    if (cell === null || cell === undefined) return '""'
    const str = String(cell)
    // Escape double quotes by doubling them per RFC 4180
    const escaped = str.replace(/"/g, '""')
    return `"${escaped}"`
  }

  const csvRows = [
    headers.map(h => sanitizeCell(h)).join(','),
    ...rows.map(row => row.map(cell => sanitizeCell(cell)).join(','))
  ]
  const csvContent = '\uFEFF' + csvRows.join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.style.display = 'none'
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    a.remove()
    window.URL.revokeObjectURL(url)
  }, 1000)
}
