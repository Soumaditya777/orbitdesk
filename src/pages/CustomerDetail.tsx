import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Repeat2,
  ShoppingBag,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { getCustomerStats, SEGMENT_META } from '@/lib/segments'
import { formatCurrency, formatDate, formatNumber, relativeTime } from '@/lib/utils'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  InfoRow,
  PageHeader,
  SegmentBadge,
} from '@/components/ui'

export function CustomerDetailPage() {
  const { customerId } = useParams()
  const { state } = useStore()
  const customer = state.customers.find((item) => item.id === customerId)
  const client = state.clients.find((item) => item.id === customer?.clientId)

  const data = useMemo(() => {
    if (!customer) return null
    const orders = state.orders
      .filter((order) => order.customerId === customer.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return { orders, stats: getCustomerStats(customer, state.orders) }
  }, [customer, state.orders])

  if (!customer || !client || !data) {
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="Customer not found"
          description="This customer profile does not exist in the demo workspace."
          action={
            <Link to="/customers">
              <Button variant="outline" icon={ArrowLeft}>
                Back to directory
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const { stats, orders } = data
  const meta = SEGMENT_META[stats.segment]
  const clientCampaigns = state.campaigns.filter(
    (campaign) => campaign.clientId === client.id && campaign.segment === stats.segment,
  )
  const categories = Array.from(
    orders.reduce((map, order) => {
      map.set(order.category, (map.get(order.category) ?? 0) + order.amount)
      return map
    }, new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1])

  return (
    <div className="space-y-5 animate-fade-in">
      <Link to="/customers" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" />
        Customer directory
      </Link>

      <PageHeader
        eyebrow="Customer profile"
        title={
          <span className="flex items-center gap-3">
            <Avatar
              initials={customer.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
              color={client.brandColor}
              size="lg"
            />
            <span>
              {customer.name}
              <span className="ml-2 align-middle">
                <SegmentBadge segment={stats.segment} />
              </span>
            </span>
          </span>
        }
        description={`${client.name} · ${customer.city} · joined ${formatDate(customer.joinedAt)} · preferred channel ${customer.channel}`}
        actions={
          <Link to={`/campaigns?segment=${encodeURIComponent(stats.segment)}&client=${client.id}`}>
            <Button variant="outline" size="sm" icon={Megaphone}>
              Create campaign for segment
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Lifetime value', value: formatCurrency(stats.lifetimeValue), hint: `${stats.orderCount} orders`, icon: Wallet },
          { label: 'Average order value', value: formatCurrency(stats.averageOrderValue), hint: 'Across all orders', icon: ShoppingBag },
          { label: 'Last purchase', value: stats.lastPurchaseAt ? relativeTime(stats.lastPurchaseAt) : '—', hint: stats.lastPurchaseAt ? formatDate(stats.lastPurchaseAt, 'day') : 'No orders', icon: CalendarDays },
          { label: 'Segment', value: stats.segment, hint: meta.description, icon: Users },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">{stat.label}</p>
              <stat.icon className="h-3.5 w-3.5 text-faint" />
            </div>
            <p className="mt-1.5 text-[18px] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">{stat.value}</p>
            <p className="mt-1 line-clamp-1 text-[10px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Purchase history" description={`${orders.length} demo transactions · newest first`} />
          {orders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No orders yet" description="This customer has not completed a purchase." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase tracking-[0.06em] text-faint">
                    <th className="px-4 py-2.5 font-medium">Order</th>
                    <th className="px-3 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Channel</th>
                    <th className="px-3 py-2.5 font-medium">Category</th>
                    <th className="px-3 py-2.5 text-right font-medium">Items</th>
                    <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {orders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-[10.5px] text-ink-soft">{order.id}</td>
                      <td className="px-3 py-2.5 text-[11px] text-ink-soft">{formatDate(order.date, 'day')}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={order.channel === 'In-store' ? 'neutral' : order.channel === 'App' ? 'violet' : 'info'}>
                          {order.channel}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-ink-soft">{order.category}</td>
                      <td className="px-3 py-2.5 text-right text-[11px] tabular-nums text-muted">{order.items}</td>
                      <td className="px-4 py-2.5 text-right text-[11.5px] font-semibold tabular-nums text-ink">
                        {formatCurrency(order.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Profile details" />
            <div className="divide-y divide-line px-4 py-1">
              <InfoRow
                label="Email"
                value={
                  <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-1 text-brand hover:underline">
                    <Mail className="h-3 w-3" /> {customer.email}
                  </a>
                }
              />
              <InfoRow
                label="Phone"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-faint" /> {customer.phone}
                  </span>
                }
              />
              <InfoRow
                label="City"
                value={
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-faint" /> {customer.city}
                  </span>
                }
              />
              <InfoRow label="Preferred channel" value={customer.channel} />
              <InfoRow label="Client" value={client.name} />
              <InfoRow label="Joined" value={formatDate(customer.joinedAt)} />
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-line px-4 py-3">
              {customer.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-[10px] text-ink-soft">
                  <Tag className="h-2.5 w-2.5 text-faint" /> {tag}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Segment reasoning" description="Computed from orders, recency and LTV" />
            <div className="p-4">
              <div className={`rounded-lg border p-3 ${meta.soft} ${meta.border}`}>
                <p className={`flex items-center gap-1.5 text-[11px] font-semibold ${meta.text}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {stats.segment} · {meta.description}
                </p>
              </div>
              <div className="mt-3 space-y-1">
                <InfoRow label="Orders placed" value={formatNumber(stats.orderCount)} />
                <InfoRow label="Lifetime value" value={formatCurrency(stats.lifetimeValue)} />
                <InfoRow label="Avg order value" value={formatCurrency(stats.averageOrderValue)} />
                <InfoRow
                  label="Days since purchase"
                  value={stats.daysSinceLastPurchase === null ? '—' : `${stats.daysSinceLastPurchase} days`}
                />
              </div>
              <div className="mt-2 flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2 text-[10px] text-muted">
                <Repeat2 className="h-3 w-3 shrink-0" />
                {stats.orderCount >= 2 ? 'Repeat buyer — eligible for loyalty journeys.' : 'Single purchase — target a second order.'}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Top categories" description="Lifetime spend by category" />
            <div className="space-y-2.5 p-4">
              {categories.slice(0, 4).map(([category, amount]) => (
                <div key={category}>
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-ink-soft">{category}</span>
                    <span className="font-medium tabular-nums text-ink">{formatCurrency(amount)}</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.max(6, (amount / (categories[0]?.[1] || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Relevant campaigns" description={`${clientCampaigns.length} campaigns targeted this segment`} />
            <div className="divide-y divide-line">
              {clientCampaigns.slice(0, 3).map((campaign) => (
                <Link key={campaign.id} to={`/campaigns/${campaign.id}`} className="block px-4 py-2.5 hover:bg-slate-50">
                  <p className="line-clamp-1 text-[11.5px] font-medium text-ink">{campaign.name}</p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {campaign.channel} · {campaign.status}
                  </p>
                </Link>
              ))}
              {clientCampaigns.length === 0 ? (
                <p className="px-4 py-5 text-center text-[11px] text-muted">No campaigns for this segment yet.</p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
