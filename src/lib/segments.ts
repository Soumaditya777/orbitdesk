import type { Customer, CustomerStats, Order, Segment } from './types'
import { daysBetween, parseDate } from './utils'

export const SEGMENTS: Segment[] = ['VIP', 'Loyal', 'New', 'At Risk', 'Dormant']

export const SEGMENT_META: Record<
  Segment,
  { label: string; description: string; color: string; soft: string; text: string; border: string }
> = {
  VIP: {
    label: 'VIP',
    description: 'High lifetime value, recent and frequent purchases',
    color: '#7c3aed',
    soft: 'bg-violet-soft',
    text: 'text-violet',
    border: 'border-violet/20',
  },
  Loyal: {
    label: 'Loyal',
    description: 'Repeat buyers with a healthy purchase cadence',
    color: '#2563eb',
    soft: 'bg-brand-soft',
    text: 'text-brand',
    border: 'border-brand/20',
  },
  New: {
    label: 'New',
    description: 'Joined recently with one or two purchases',
    color: '#0891b2',
    soft: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
  },
  'At Risk': {
    label: 'At Risk',
    description: 'No purchase in 61–120 days, needs re-engagement',
    color: '#d97706',
    soft: 'bg-warning-soft',
    text: 'text-warning',
    border: 'border-warning/20',
  },
  Dormant: {
    label: 'Dormant',
    description: 'No purchase in 120+ days, win-back candidate',
    color: '#94a3b8',
    soft: 'bg-slate-100',
    text: 'text-slate-500',
    border: 'border-slate-200',
  },
}

export function computeSegment(
  input: { orderCount: number; lifetimeValue: number; lastPurchaseAt: string | null; joinedAt: string },
  now = new Date(),
): Segment {
  if (input.orderCount === 0) {
    return daysBetween(input.joinedAt, now) <= 30 ? 'New' : 'Dormant'
  }
  const daysSince = input.lastPurchaseAt ? daysBetween(input.lastPurchaseAt, now) : 999
  if (daysSince > 120) return 'Dormant'
  if (daysSince > 60) return 'At Risk'
  if (input.orderCount >= 6 && input.lifetimeValue >= 12_000) return 'VIP'
  if (daysBetween(input.joinedAt, now) <= 45 && input.orderCount <= 2) return 'New'
  if (input.orderCount >= 3) return 'Loyal'
  if (daysBetween(input.joinedAt, now) <= 60) return 'New'
  return 'Loyal'
}

export function getCustomerStats(customer: Customer, orders: Order[], now = new Date()): CustomerStats {
  const customerOrders = orders
    .filter((order) => order.customerId === customer.id)
    .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
  const lifetimeValue = customerOrders.reduce((total, order) => total + order.amount, 0)
  const orderCount = customerOrders.length
  const lastPurchaseAt = customerOrders[0]?.date ?? null
  const segment = computeSegment(
    { orderCount, lifetimeValue, lastPurchaseAt, joinedAt: customer.joinedAt },
    now,
  )
  return {
    orderCount,
    lifetimeValue,
    averageOrderValue: orderCount ? lifetimeValue / orderCount : 0,
    lastPurchaseAt,
    daysSinceLastPurchase: lastPurchaseAt ? daysBetween(lastPurchaseAt, now) : null,
    segment,
  }
}

export function getSegmentCounts(customers: Customer[], orders: Order[], now = new Date()) {
  const counts: Record<Segment, number> = { VIP: 0, Loyal: 0, New: 0, 'At Risk': 0, Dormant: 0 }
  for (const customer of customers) {
    const stats = getCustomerStats(customer, orders, now)
    counts[stats.segment] += 1
  }
  return counts
}
