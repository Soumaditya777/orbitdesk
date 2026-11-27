import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Download, Search, SlidersHorizontal, Users } from 'lucide-react'
import { useStore } from '@/lib/store'
import { computeSegment, SEGMENTS, SEGMENT_META } from '@/lib/segments'
import type { Customer, CustomerStats, Segment } from '@/lib/types'
import { cn, formatCompactCurrency, formatCurrency, formatNumber, formatPercent, relativeTime } from '@/lib/utils'
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SegmentBadge,
  Select,
  useToast,
} from '@/components/ui'

type SortKey = 'ltv' | 'recent' | 'name' | 'orders'
type SegmentFilter = 'All' | Segment

interface Row {
  customer: Customer
  stats: CustomerStats
}

export function CustomersPage() {
  const { state, selectedClientId } = useStore()
  const { toast } = useToast()
  const compact = state.settings.workspace.compactTables
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [segment, setSegment] = useState<SegmentFilter>((params.get('segment') as SegmentFilter) || 'All')
  const [sort, setSort] = useState<SortKey>('ltv')
  const [page, setPage] = useState(1)
  const perPage = 10

  useEffect(() => {
    const nextQuery = params.get('q') ?? ''
    setQuery(nextQuery)
    const nextSegment = (params.get('segment') as SegmentFilter) || 'All'
    setSegment(SEGMENTS.includes(nextSegment as Segment) ? nextSegment : 'All')
    setPage(1)
  }, [params])

  const scopedCustomers = useMemo(
    () =>
      selectedClientId === 'all'
        ? state.customers
        : state.customers.filter((customer) => customer.clientId === selectedClientId),
    [state.customers, selectedClientId],
  )

  const rows = useMemo<Row[]>(() => {
    const ordersByCustomer = new Map<string, typeof state.orders>()
    state.orders.forEach((order) => {
      const existing = ordersByCustomer.get(order.customerId)
      if (existing) existing.push(order)
      else ordersByCustomer.set(order.customerId, [order])
    })
    return scopedCustomers.map((customer) => {
      const orders = ordersByCustomer.get(customer.id) ?? []
      const lifetimeValue = orders.reduce((sum, order) => sum + order.amount, 0)
      const lastPurchaseAt = orders.length
        ? orders.reduce((latest, order) => (new Date(order.date) > new Date(latest) ? order.date : latest), orders[0].date)
        : null
      const stats: CustomerStats = {
        orderCount: orders.length,
        lifetimeValue,
        averageOrderValue: orders.length ? lifetimeValue / orders.length : 0,
        lastPurchaseAt,
        daysSinceLastPurchase: lastPurchaseAt
          ? Math.floor((Date.now() - new Date(lastPurchaseAt).getTime()) / 86_400_000)
          : null,
        segment: computeSegment(
          { orderCount: orders.length, lifetimeValue, lastPurchaseAt, joinedAt: customer.joinedAt },
          new Date(),
        ),
      }
      return { customer, stats }
    })
  }, [scopedCustomers, state.orders])

  const segmentStats = useMemo(() => {
    return SEGMENTS.map((key) => {
      const members = rows.filter((row) => row.stats.segment === key)
      return {
        segment: key,
        count: members.length,
        share: rows.length ? (members.length / rows.length) * 100 : 0,
        ltv: members.reduce((sum, row) => sum + row.stats.lifetimeValue, 0),
      }
    })
  }, [rows])

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    const result = rows.filter(({ customer, stats }) => {
      const matchesSegment = segment === 'All' || stats.segment === segment
      const matchesQuery =
        !search ||
        [customer.name, customer.email, customer.phone, customer.city, customer.tags.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(search)
      return matchesSegment && matchesQuery
    })
    return result.sort((a, b) => {
      if (sort === 'name') return a.customer.name.localeCompare(b.customer.name)
      if (sort === 'orders') return b.stats.orderCount - a.stats.orderCount
      if (sort === 'recent') {
        return (b.stats.lastPurchaseAt ? new Date(b.stats.lastPurchaseAt).getTime() : 0) -
          (a.stats.lastPurchaseAt ? new Date(a.stats.lastPurchaseAt).getTime() : 0)
      }
      return b.stats.lifetimeValue - a.stats.lifetimeValue
    })
  }, [rows, query, segment, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage))
  useEffect(() => {
    if (page > pageCount) setPage(1)
  }, [page, pageCount])
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)
  const totalLtv = filtered.reduce((sum, row) => sum + row.stats.lifetimeValue, 0)
  const avgLtv = filtered.length ? totalLtv / filtered.length : 0

  function applySegment(next: SegmentFilter) {
    setSegment(next)
    setPage(1)
    const nextParams = new URLSearchParams(params)
    if (next === 'All') nextParams.delete('segment')
    else nextParams.set('segment', next)
    setParams(nextParams, { replace: true })
  }

  function exportCustomers() {
    const csv = [
      ['Name', 'Email', 'Phone', 'City', 'Segment', 'Orders', 'Lifetime value', 'AOV', 'Last purchase'],
      ...filtered.map(({ customer, stats }) => [
        customer.name,
        customer.email,
        customer.phone,
        customer.city,
        stats.segment,
        String(stats.orderCount),
        String(Math.round(stats.lifetimeValue)),
        String(Math.round(stats.averageOrderValue)),
        stats.lastPurchaseAt ?? '',
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'orbitdesk-customers.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Customer directory exported', description: `${filtered.length} rows downloaded as CSV.` })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Customer intelligence"
        title="Customer directory"
        description="A unified view of retail customers, lifetime value and lifecycle segments. Segments are computed from the same order data used across the workspace."
        actions={
          <Button variant="outline" size="sm" icon={Download} onClick={exportCustomers}>
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {segmentStats.map((stat) => {
          const meta = SEGMENT_META[stat.segment]
          const active = segment === stat.segment
          return (
            <button
              key={stat.segment}
              onClick={() => applySegment(active ? 'All' : stat.segment)}
              className={cn(
                'rounded-xl border bg-white p-3.5 text-left shadow-card transition-all hover:shadow-lift',
                active ? 'border-brand ring-1 ring-brand/10' : 'border-line',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-[10.5px] font-semibold" style={{ color: meta.color }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {stat.segment}
                </span>
                <span className="text-[10px] text-faint">{stat.share.toFixed(0)}%</span>
              </div>
              <p className="mt-1.5 text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">
                {formatNumber(stat.count)}
              </p>
              <p className="mt-1 text-[10px] text-muted">{formatCompactCurrency(stat.ltv)} lifetime value</p>
            </button>
          )
        })}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Search by name, email, phone, city or tag…"
              className="pl-8"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-[10.5px] text-muted sm:flex">
              <SlidersHorizontal className="h-3 w-3" /> Sort
            </span>
            <Select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="w-40">
              <option value="ltv">Lifetime value</option>
              <option value="recent">Recent purchase</option>
              <option value="orders">Order count</option>
              <option value="name">Name A–Z</option>
            </Select>
            {segment !== 'All' ? (
              <Button variant="ghost" size="sm" onClick={() => applySegment('All')}>
                Clear segment
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line bg-slate-50/60 px-4 py-2.5 text-[10.5px] text-muted">
          <span>
            <span className="font-semibold text-ink">{formatNumber(filtered.length)}</span> customers
          </span>
          <span>
            Total LTV <span className="font-semibold text-ink">{formatCurrency(totalLtv)}</span>
          </span>
          <span>
            Avg LTV <span className="font-semibold text-ink">{formatCurrency(avgLtv)}</span>
          </span>
          <span className="ml-auto hidden sm:inline">
            Scope: {selectedClientId === 'all' ? 'all clients' : state.clients.find((client) => client.id === selectedClientId)?.name}
          </span>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers match these filters"
            description="Adjust the search term or choose another lifecycle segment. New demo customers appear here as orders are recorded."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('')
                  applySegment('All')
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className={cn("w-full min-w-[820px] border-collapse text-left", compact && "[&_td]:py-1.5")}>
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase tracking-[0.06em] text-faint">
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-3 py-2.5 font-medium">Client</th>
                    <th className="px-3 py-2.5 font-medium">Segment</th>
                    <th className="px-3 py-2.5 text-right font-medium">Orders</th>
                    <th className="px-3 py-2.5 text-right font-medium">Lifetime value</th>
                    <th className="px-3 py-2.5 text-right font-medium">AOV</th>
                    <th className="px-3 py-2.5 font-medium">Last purchase</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginated.map(({ customer, stats }) => {
                    const client = state.clients.find((item) => item.id === customer.clientId)
                    return (
                      <tr key={customer.id} className="group transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              initials={customer.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                              color={client?.brandColor ?? '#475569'}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/customers/${customer.id}`}
                                className="block truncate text-[12px] font-medium text-ink hover:text-brand"
                              >
                                {customer.name}
                              </Link>
                              <p className="truncate text-[10.5px] text-muted">{customer.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-[11px] text-ink-soft">{client?.name ?? '—'}</span>
                          <p className="text-[10px] text-faint">{customer.city}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <SegmentBadge segment={stats.segment} />
                        </td>
                        <td className="px-3 py-2.5 text-right text-[11.5px] tabular-nums text-ink-soft">{stats.orderCount}</td>
                        <td className="px-3 py-2.5 text-right text-[11.5px] font-semibold tabular-nums text-ink">
                          {formatCurrency(stats.lifetimeValue)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[11px] tabular-nums text-ink-soft">
                          {formatCurrency(stats.averageOrderValue)}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-[11px] text-ink-soft">{relativeTime(stats.lastPurchaseAt)}</span>
                          <p className="text-[10px] text-faint">
                            {stats.daysSinceLastPurchase !== null ? `${stats.daysSinceLastPurchase} days ago` : 'No orders'}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link to={`/customers/${customer.id}`}>
                            <Button variant="ghost" size="icon" aria-label={`View ${customer.name}`}>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col items-start justify-between gap-2 border-t border-line px-4 py-3 sm:flex-row sm:items-center">
              <p className="text-[10.5px] text-muted">
                Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
                  <ChevronLeft className="h-3 w-3" /> Prev
                </Button>
                <span className="px-2 text-[11px] text-muted">
                  Page {page} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pageCount}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <p className="text-[10px] text-faint">
        Segment rules: VIP = 5+ orders and ₹10K+ LTV with a purchase in the last 60 days · At Risk = no purchase in 61–120 days ·
        Dormant = no purchase in 120+ days · New = joined within 45 days. Percentages are share of the current scope.
        {segment !== 'All' ? ` Viewing ${formatPercent(segmentStats.find((stat) => stat.segment === segment)?.share ?? 0, 0)} of the base.` : ''}
      </p>
    </div>
  )
}
