import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  Download,
  Info,
  LifeBuoy,
  Megaphone,
  PlugZap,
  Repeat2,
  ShoppingBag,
  Users,
  XCircle,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { clientProgress, getOverview } from '@/lib/analytics'
import { formatCompactCurrency, formatCompactNumber, formatCurrency, formatNumber, formatPercent, relativeTime } from '@/lib/utils'
import type { DateRange } from '@/lib/types'
import { Button, Card, CardHeader, KpiCard, PageHeader, Progress, StatusBadge, TabBar, useToast } from '@/components/ui'
import { CampaignBarChart, ChannelDonut, RetentionChart, RevenueChart, Sparkline } from '@/components/charts'

const RANGE_LABELS: Record<DateRange, string> = {
  '7d': '7D',
  '30d': '30D',
  '90d': '90D',
  '12m': '12M',
  all: 'All',
}

const activityIcons = {
  campaign: Megaphone,
  integration: PlugZap,
  support: LifeBuoy,
  onboarding: CheckCircle2,
  client: Building2,
  customer: Users,
  settings: Info,
}

const toneStyles = {
  positive: { icon: CheckCircle2, className: 'text-success bg-success-soft' },
  warning: { icon: AlertTriangle, className: 'text-warning bg-warning-soft' },
  critical: { icon: XCircle, className: 'text-danger bg-danger-soft' },
  info: { icon: Info, className: 'text-brand bg-brand-soft' },
}

export function OverviewPage() {
  const { state, selectedClientId } = useStore()
  const [range, setRange] = useState<DateRange>('30d')
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue')
  const { toast } = useToast()

  const overview = useMemo(
    () => getOverview(state, selectedClientId, range),
    [state, selectedClientId, range],
  )

  const activeClient = state.clients.find((client) => client.id === selectedClientId)
  const sentCampaigns = overview.campaigns.filter(
    (campaign) => campaign.status === 'Completed' || campaign.status === 'Active',
  )
  const campaignChart = sentCampaigns
    .slice()
    .sort((a, b) => b.metrics.revenue - a.metrics.revenue)
    .slice(0, 4)
    .map((campaign) => ({
      name: campaign.name.length > 20 ? `${campaign.name.slice(0, 20)}…` : campaign.name,
      revenue: campaign.metrics.revenue,
      roi: campaign.budget ? ((campaign.metrics.revenue - campaign.budget) / campaign.budget) * 100 : 0,
    }))

  const periodRevenue = overview.totals.revenue
  const activeCampaigns = overview.campaigns.filter((campaign) => campaign.status === 'Active')

  function exportCsv() {
    const rows = [
      ['ORBITDESK executive overview'],
      ['Scope', activeClient?.name ?? 'All clients'],
      ['Range', RANGE_LABELS[range]],
      [],
      ['Period', 'Revenue (INR)', 'Orders'],
      ...overview.revenueSeries.map((point) => [point.label, String(point.revenue), String(point.orders)]),
      [],
      ['Total revenue', String(overview.totals.revenue)],
      ['Active customers', String(overview.totals.activeCustomers)],
      ['Repeat purchase rate', overview.totals.repeatRate.toFixed(2)],
      ['Average order value', overview.totals.aov.toFixed(2)],
      ['Campaign attributed revenue', String(overview.campaignSummary.revenue)],
    ]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `orbitdesk-overview-${range}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Overview exported', description: 'A CSV snapshot of the current demo metrics was downloaded.' })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Executive overview"
        title={activeClient ? `${activeClient.name} performance` : 'Portfolio performance'}
        description={
          activeClient
            ? `${activeClient.industry} · ${activeClient.locations.length} location${activeClient.locations.length > 1 ? 's' : ''} · implementation ${clientProgress(activeClient).percent}% complete`
            : `Revenue, retention and delivery health across ${state.clients.length} retail clients. Every metric is derived from the same demo dataset.`
        }
        actions={
          <>
            <TabBar
              tabs={(Object.keys(RANGE_LABELS) as DateRange[]).map((value) => ({ value, label: RANGE_LABELS[value] }))}
              value={range}
              onChange={setRange}
            />
            <Button variant="outline" size="sm" icon={Download} onClick={exportCsv}>
              Export
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue"
          value={formatCurrency(overview.totals.revenue)}
          delta={overview.deltas.revenue}
          icon={CircleDollarSign}
          caption="vs previous period"
          spark={<Sparkline data={overview.revenueSeries.map((point) => point.revenue)} color="#2563eb" />}
        />
        <KpiCard
          label="Active customers"
          value={formatNumber(overview.totals.activeCustomers)}
          delta={overview.deltas.activeCustomers}
          icon={Users}
          spark={<Sparkline data={overview.revenueSeries.map((point) => point.orders)} color="#0891b2" />}
        />
        <KpiCard
          label="Repeat purchase rate"
          value={formatPercent(overview.totals.repeatRate)}
          delta={overview.deltas.repeatRate}
          deltaSuffix="pts"
          icon={Repeat2}
          caption="vs previous period"
        />
        <KpiCard
          label="Average order value"
          value={formatCurrency(overview.totals.aov)}
          delta={overview.deltas.aov}
          icon={ShoppingBag}
          caption={`${formatNumber(overview.totals.orderCount)} orders in range`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue trend"
            description={`${RANGE_LABELS[range]} view · ${activeClient?.name ?? 'all clients'} · gross merchandise value from demo orders`}
            action={
              <TabBar
                tabs={[
                  { value: 'revenue', label: 'Revenue' },
                  { value: 'orders', label: 'Orders' },
                ]}
                value={metric}
                onChange={setMetric}
              />
            }
          />
          <div className="px-3 pb-3 pt-4">
            <div className="h-[252px]">
              <RevenueChart data={overview.revenueSeries} metric={metric} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-2 pt-3">
              <p className="text-[11px] text-muted">
                Period total{' '}
                <span className="ml-1 font-semibold text-ink tabular-nums">{formatCurrency(periodRevenue)}</span>
              </p>
              <p className="text-[11px] text-muted">
                Orders <span className="ml-1 font-semibold text-ink tabular-nums">{formatNumber(overview.totals.orderCount)}</span>
              </p>
              <p className="ml-auto flex items-center gap-1 text-[11px] text-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${overview.deltas.revenue >= 0 ? 'bg-success' : 'bg-danger'}`} />
                {overview.deltas.revenue >= 0 ? 'Growing' : 'Softening'} vs prior period
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Customer retention"
            description="Returning customers as a share of monthly buyers"
            action={<span className="rounded-md bg-violet-soft px-2 py-1 text-[10px] font-semibold text-violet">12 months</span>}
          />
          <div className="h-[212px] px-2 pt-4">
            <RetentionChart data={overview.retentionSeries} />
          </div>
          <div className="grid grid-cols-2 divide-x divide-line border-t border-line">
            <div className="px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-faint">Latest returning share</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {formatPercent(overview.retentionSeries[overview.retentionSeries.length - 1]?.retention ?? 0, 0)}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-faint">New customers this month</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {formatNumber(overview.retentionSeries[overview.retentionSeries.length - 1]?.new ?? 0)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Campaign performance"
            description="Attributed demo revenue and efficiency across sent campaigns"
            action={
              <Link to="/campaigns" className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:text-brand-strong">
                Manage campaigns <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-0 divide-x divide-line border-b border-line sm:grid-cols-4">
            {[
              { label: 'Attributed revenue', value: formatCompactCurrency(overview.campaignSummary.revenue) },
              { label: 'Blended ROI', value: `${overview.campaignSummary.roi.toFixed(0)}%` },
              { label: 'Conversions', value: formatCompactNumber(overview.campaignSummary.conversions) },
              { label: 'Active campaigns', value: String(activeCampaigns.length) },
            ].map((stat) => (
              <div key={stat.label} className="px-4 py-3">
                <p className="text-[10px] uppercase tracking-wide text-faint">{stat.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-ink tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2 p-4 md:grid-cols-5">
            <div className="h-[168px] md:col-span-3">
              {campaignChart.length ? (
                <CampaignBarChart data={campaignChart} />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted">No sent campaigns yet.</div>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              {sentCampaigns.slice(0, 3).map((campaign) => {
                const roi = campaign.budget ? ((campaign.metrics.revenue - campaign.budget) / campaign.budget) * 100 : 0
                return (
                  <Link
                    key={campaign.id}
                    to={`/campaigns/${campaign.id}`}
                    className="block rounded-lg border border-line p-2.5 transition-colors hover:border-brand-line hover:bg-brand-soft/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="line-clamp-1 text-[11.5px] font-medium text-ink">{campaign.name}</p>
                      <StatusBadge status={campaign.status} dot={false} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted">
                      <span>{campaign.channel} · {campaign.segment}</span>
                      <span className={roi >= 0 ? 'font-semibold text-success' : 'font-semibold text-danger'}>
                        {roi.toFixed(0)}% ROI
                      </span>
                    </div>
                  </Link>
                )
              })}
              {sentCampaigns.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-muted">Launch a campaign to see performance here.</p>
              ) : null}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Signals & next actions"
            description="Deterministic rules running on the current demo data"
            action={<span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">Rules engine</span>}
          />
          <div className="divide-y divide-line">
            {overview.insights.map((insight) => {
              const style = toneStyles[insight.tone]
              const Icon = style.icon
              return (
                <div key={insight.id} className="flex gap-2.5 px-4 py-3">
                  <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${style.className}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold leading-snug text-ink">{insight.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{insight.description}</p>
                    {insight.actionLabel && insight.actionTo ? (
                      <Link
                        to={insight.actionTo}
                        className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand hover:text-brand-strong"
                      >
                        {insight.actionLabel} <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent client activity"
            description="Implementation, campaign and support events across the workspace"
          />
          <div className="divide-y divide-line">
            {overview.activity.slice(0, 6).map((entry) => {
              const Icon = activityIcons[entry.type] ?? Info
              const client = state.clients.find((item) => item.id === entry.clientId)
              return (
                <div key={entry.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-slate-50 text-slate-500">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <p className="text-[12px] font-medium text-ink">{entry.title}</p>
                      {client ? <span className="text-[10px] text-faint">{client.name}</span> : null}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{entry.description}</p>
                  </div>
                  <span className="shrink-0 text-[10px] text-faint">{relativeTime(entry.at)}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Implementation snapshot"
              description="Onboarding completion by client"
              action={
                <Link to="/clients" className="text-[11px] font-medium text-brand hover:text-brand-strong">
                  All clients
                </Link>
              }
            />
            <div className="space-y-3.5 p-4">
              {overview.clients.map((client) => {
                const progress = clientProgress(client)
                return (
                  <Link key={client.id} to={`/clients/${client.id}`} className="block group">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded text-[8px] font-bold text-white"
                          style={{ backgroundColor: client.brandColor }}
                        >
                          {client.initials}
                        </span>
                        <span className="truncate text-[11.5px] font-medium text-ink group-hover:text-brand">{client.name}</span>
                      </div>
                      <StatusBadge status={client.status} dot={false} />
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress
                        value={progress.percent}
                        size="sm"
                        tone={progress.percent === 100 ? 'success' : progress.percent > 50 ? 'brand' : 'warning'}
                      />
                      <span className="w-8 shrink-0 text-right text-[10px] font-medium tabular-nums text-muted">{progress.percent}%</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Revenue by order channel" description="Current range · demo orders" />
            <div className="h-[152px] px-2 pt-3">
              <ChannelDonut data={overview.orderChannels} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
