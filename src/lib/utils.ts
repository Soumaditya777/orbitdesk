import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { DateRange } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatCurrency(value: number, compact = false) {
  if (!Number.isFinite(value)) return '₹0'
  if (compact) return formatCompactCurrency(value)
  return inr.format(Math.round(value))
}

export function formatCompactCurrency(value: number) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 10_000_000) return `${sign}₹${trimZero(abs / 10_000_000)}Cr`
  if (abs >= 100_000) return `${sign}₹${trimZero(abs / 100_000)}L`
  if (abs >= 1_000) return `${sign}₹${trimZero(abs / 1_000)}K`
  return `${sign}₹${Math.round(abs)}`
}

function trimZero(n: number) {
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

const numberFormat = new Intl.NumberFormat('en-IN')

export function formatNumber(value: number) {
  if (!Number.isFinite(value)) return '0'
  return numberFormat.format(Math.round(value))
}

export function formatCompactNumber(value: number) {
  const abs = Math.abs(value)
  if (abs >= 10_000_000) return `${trimZero(value / 10_000_000)}Cr`
  if (abs >= 100_000) return `${trimZero(value / 100_000)}L`
  if (abs >= 1_000) return `${trimZero(value / 1_000)}K`
  return String(Math.round(value))
}

export function formatPercent(value: number, digits = 1) {
  if (!Number.isFinite(value)) return '0%'
  return `${value.toFixed(digits)}%`
}

export function formatDelta(value: number, digits = 1) {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(digits)}%`
}

export function percentChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100
  return ((current - previous) / previous) * 100
}

export function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function parseDate(value: string | Date) {
  return value instanceof Date ? value : new Date(value)
}

export function formatDate(value: string | Date | null | undefined, style: 'short' | 'medium' | 'long' | 'day' = 'medium') {
  if (!value) return '—'
  const date = parseDate(value)
  if (Number.isNaN(date.getTime())) return '—'
  if (style === 'short') {
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  }
  if (style === 'day') {
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  if (style === 'long') {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = parseDate(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${formatDate(date, 'day')}, ${date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })}`
}

export function formatTime(value: string | Date) {
  return parseDate(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function relativeTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = parseDate(value)
  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

export function daysBetween(a: string | Date, b: string | Date = new Date()) {
  const first = parseDate(a).getTime()
  const second = parseDate(b).getTime()
  return Math.floor((second - first) / 86_400_000)
}

export function addDays(date: Date, days: number) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

export function startOfDay(date: Date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export function iso(date: Date) {
  return date.toISOString()
}

export function daysAgoIso(days: number, hours = 0) {
  return iso(addDays(new Date(), -days + hours / 24))
}

export function dateRangeStart(range: DateRange, now = new Date()) {
  if (range === 'all') return new Date(0)
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365
  return startOfDay(addDays(now, -days + 1))
}

export function dateRangeDays(range: DateRange) {
  if (range === '7d') return 7
  if (range === '30d') return 30
  if (range === '90d') return 90
  if (range === '12m') return 365
  return 365
}

export function previousRange(range: DateRange, now = new Date()) {
  const days = dateRangeDays(range)
  const end = addDays(dateRangeStart(range, now), -1)
  const start = startOfDay(addDays(end, -days + 1))
  return { start, end }
}

export function currentRange(range: DateRange, now = new Date()) {
  return { start: dateRangeStart(range, now), end: now }
}

export function inRange(value: string, start: Date, end: Date) {
  const date = parseDate(value).getTime()
  return date >= start.getTime() && date <= end.getTime()
}

export function pct(part: number, total: number) {
  if (total <= 0) return 0
  return (part / total) * 100
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function titleCase(value: string) {
  return value.replace(/\b\w/g, (c) => c.toUpperCase())
}

export function sum(values: number[]) {
  return values.reduce((acc, value) => acc + value, 0)
}

export function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values))
}

/** Deterministic PRNG used only to generate stable demo data. */
export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function pick<T>(random: () => number, values: T[]): T {
  return values[Math.floor(random() * values.length)]
}

export function range(count: number) {
  return Array.from({ length: count }, (_, index) => index)
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function statusTone(status: string) {
  switch (status) {
    case 'Live':
    case 'connected':
    case 'Completed':
    case 'Resolved':
      return 'success' as const
    case 'Onboarding':
    case 'Scheduled':
    case 'In Progress':
    case 'warning':
      return 'warning' as const
    case 'Active':
    case 'Open':
      return 'info' as const
    case 'Paused':
    case 'failed':
    case 'Critical':
      return 'danger' as const
    default:
      return 'neutral' as const
  }
}
