import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Megaphone,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { campaignConversionRate, campaignRoi } from '@/lib/analytics'
import { getCustomerStats, SEGMENT_META } from '@/lib/segments'
import {
  cn,
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
} from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DemoNote,
  EmptyState,
  InfoRow,
  PageHeader,
  SegmentBadge,
  StatusBadge,
  useToast,
} from '@/components/ui'
import { CampaignFunnel } from '@/components/charts'
import { CampaignFormDialog, CHANNEL_ICONS } from './Campaigns'

export function CampaignDetailPage() {
  const { campaignId } = useParams()
  const navigate = useNavigate()
  const { state, launchCampaign, completeCampaign, deleteCampaign } = useStore()
  const { toast } = useToast()
  const campaign = state.campaigns.find((item) => item.id === campaignId)
  const client = state.clients.find((item) => item.id === campaign?.clientId)
  const [editOpen, setEditOpen] = useState(false)
  const [launchOpen, setLaunchOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [launching, setLaunching] = useState(false)

  const audience = useMemo(() => {
    if (!campaign) return []
    return state.customers
      .filter(
        (customer) =>
          customer.clientId === campaign.clientId &&
          getCustomerStats(customer, state.orders).segment === campaign.segment,
      )
      .slice(0, 5)
  }, [campaign, state.customers, state.orders])

  if (!campaign || !client) {
    return (
      <Card>
        <EmptyState
          icon={Megaphone}
          title="Campaign not found"
          description="This campaign does not exist or was deleted from the demo workspace."
          action={
            <Link to="/campaigns">
              <Button variant="outline" icon={ArrowLeft}>
                Back to campaigns
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const ChannelIcon = CHANNEL_ICONS[campaign.channel]
  const roi = campaignRoi(campaign)
  const conversionRate = campaignConversionRate(campaign)
  const openRate = campaign.metrics.reach ? (campaign.metrics.opens / campaign.metrics.reach) * 100 : 0
  const clickRate = campaign.metrics.opens ? (campaign.metrics.clicks / campaign.metrics.opens) * 100 : 0
  const sent = campaign.status === 'Active' || campaign.status === 'Completed'
  const meta = SEGMENT_META[campaign.segment]
  const funnel = [
    { stage: 'Audience', value: campaign.audienceSize },
    { stage: 'Reach', value: campaign.metrics.reach },
    { stage: 'Opens', value: campaign.metrics.opens },
    { stage: 'Clicks', value: campaign.metrics.clicks },
    { stage: 'Conversions', value: campaign.metrics.conversions },
  ]

  async function confirmLaunch() {
    setLaunching(true)
    await launchCampaign(campaign!.id)
    setLaunching(false)
    setLaunchOpen(false)
    toast({
      title: 'Simulated campaign launched',
      description: 'Demo delivery metrics were generated. No real messages were sent.',
    })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <Link to="/campaigns" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" />
        All campaigns
      </Link>

      <PageHeader
        eyebrow={`${client.name} · ${campaign.channel} campaign`}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500">
              <ChannelIcon className="h-4 w-4" />
            </span>
            {campaign.name}
            <StatusBadge status={campaign.status} />
          </span>
        }
        description={`${campaign.objective} · ${campaign.segment} audience · created ${formatDate(campaign.createdAt, 'day')}`}
        actions={
          <>
            <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            {campaign.status === 'Draft' || campaign.status === 'Scheduled' ? (
              <Button size="sm" icon={Play} onClick={() => setLaunchOpen(true)}>
                Launch simulation
              </Button>
            ) : null}
            {campaign.status === 'Active' ? (
              <Button
                size="sm"
                icon={CheckCircle2}
                onClick={() => {
                  completeCampaign(campaign.id)
                  toast({ title: 'Campaign completed', description: 'Final simulated metrics were recorded.' })
                }}
              >
                Complete
              </Button>
            ) : null}
            <Button variant="outline" size="sm" icon={Trash2} onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: 'Audience', value: formatNumber(campaign.audienceSize), hint: `${campaign.segment} segment` },
          { label: 'Reach', value: campaign.metrics.reach ? formatCompactNumber(campaign.metrics.reach) : '—', hint: sent ? `${formatPercent(campaign.metrics.reach / Math.max(1, campaign.audienceSize) * 100, 0)} of audience` : 'Not launched' },
          { label: 'Conversions', value: campaign.metrics.conversions ? formatNumber(campaign.metrics.conversions) : '—', hint: campaign.metrics.reach ? `${conversionRate.toFixed(1)}% conversion` : 'Awaiting launch' },
          { label: 'Attributed revenue', value: campaign.metrics.revenue ? formatCompactCurrency(campaign.metrics.revenue) : '—', hint: 'Simulated demo value' },
          { label: 'ROI', value: campaign.metrics.revenue ? `${roi.toFixed(0)}%` : '—', hint: `${formatCompactCurrency(campaign.budget)} budget` },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">{stat.label}</p>
            <p className="mt-1.5 text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">{stat.value}</p>
            <p className="mt-1 text-[10px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Delivery funnel"
            description="Simulated audience journey from send to conversion"
            action={<Badge tone="info">Demo metrics</Badge>}
          />
          {campaign.status === 'Draft' || campaign.status === 'Scheduled' ? (
            <EmptyState
              icon={Megaphone}
              title={campaign.status === 'Scheduled' ? 'Scheduled, not sent' : 'Draft campaign'}
              description={
                campaign.status === 'Scheduled'
                  ? `This campaign is scheduled for ${formatDateTime(campaign.scheduledAt)}. Launch the simulation now or wait for the scheduled date in a real deployment.`
                  : 'Launch the simulation to generate reach, open, click and conversion metrics from the demo audience.'
              }
              action={
                <Button icon={Play} onClick={() => setLaunchOpen(true)}>
                  Launch simulation
                </Button>
              }
            />
          ) : (
            <>
              <div className="h-[230px] px-3 pt-4">
                <CampaignFunnel data={funnel} />
              </div>
              <div className="grid grid-cols-2 divide-x divide-line border-t border-line sm:grid-cols-4">
                {[
                  { label: 'Open rate', value: `${openRate.toFixed(1)}%` },
                  { label: 'Click rate', value: `${clickRate.toFixed(1)}%` },
                  { label: 'Cost / conversion', value: formatCurrency(campaign.budget / Math.max(1, campaign.metrics.conversions)) },
                  { label: 'Revenue / conversion', value: formatCurrency(campaign.metrics.revenue / Math.max(1, campaign.metrics.conversions)) },
                ].map((stat) => (
                  <div key={stat.label} className="px-3 py-2.5">
                    <p className="text-[9.5px] uppercase tracking-wide text-faint">{stat.label}</p>
                    <p className="mt-0.5 text-[12px] font-semibold text-ink tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardHeader title="Campaign configuration" />
          <div className="divide-y divide-line px-4 py-1">
            <InfoRow label="Channel" value={campaign.channel} />
            <InfoRow label="Objective" value={campaign.objective} />
            <InfoRow label="Audience" value={<SegmentBadge segment={campaign.segment} />} />
            <InfoRow label="Budget" value={formatCurrency(campaign.budget)} />
            <InfoRow label="Offer" value={<span className="max-w-[200px]">{campaign.offer}</span>} />
            <InfoRow
              label="Scheduled"
              value={campaign.scheduledAt ? formatDateTime(campaign.scheduledAt) : 'Not scheduled'}
            />
            <InfoRow label="Launched" value={campaign.launchedAt ? formatDateTime(campaign.launchedAt) : '—'} />
          </div>
          {campaign.notes ? (
            <div className="border-t border-line px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Internal notes</p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{campaign.notes}</p>
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Audience sample"
            description={`${formatNumber(campaign.audienceSize)} customers match the ${campaign.segment} segment`}
            action={
              <Link to={`/customers?segment=${encodeURIComponent(campaign.segment)}`} className="text-[11px] font-medium text-brand hover:text-brand-strong">
                View segment
              </Link>
            }
          />
          <div className="divide-y divide-line">
            {audience.map((customer) => {
              const stats = getCustomerStats(customer, state.orders)
              return (
                <Link
                  key={customer.id}
                  to={`/customers/${customer.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium text-ink">{customer.name}</p>
                    <p className="text-[10px] text-muted">{customer.city} · {customer.channel} consent</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold tabular-nums text-ink">{formatCurrency(stats.lifetimeValue)}</p>
                    <p className="text-[9.5px] text-faint">{stats.orderCount} orders</p>
                  </div>
                </Link>
              )
            })}
            {audience.length === 0 ? (
              <p className="px-4 py-6 text-center text-[11px] text-muted">No customers currently match this segment.</p>
            ) : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Lifecycle" description="Campaign milestones" />
            <div className="p-4">
              <div className="space-y-3">
                {[
                  { label: 'Created', at: campaign.createdAt, done: true },
                  { label: 'Scheduled', at: campaign.scheduledAt, done: Boolean(campaign.scheduledAt) },
                  { label: 'Launched', at: campaign.launchedAt, done: Boolean(campaign.launchedAt) },
                  { label: 'Completed', at: campaign.completedAt, done: Boolean(campaign.completedAt) },
                ].map((step, index, all) => (
                  <div key={step.label} className="flex gap-2.5">
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-semibold',
                          step.done ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-400',
                        )}
                      >
                        {step.done ? <CheckCircle2 className="h-3 w-3" /> : index + 1}
                      </span>
                      {index < all.length - 1 ? <span className={cn('my-0.5 h-4 w-px', step.done ? 'bg-brand/30' : 'bg-line')} /> : null}
                    </div>
                    <div className="-mt-0.5">
                      <p className={cn('text-[11px] font-medium', step.done ? 'text-ink' : 'text-muted')}>{step.label}</p>
                      <p className="text-[9.5px] text-faint">{step.at ? formatDateTime(step.at) : 'Pending'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Segment health" />
            <div className="p-4">
              <div className="rounded-lg border p-3" style={{ backgroundColor: `${meta.color}0f`, borderColor: `${meta.color}33` }}>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: meta.color }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {campaign.segment}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-ink-soft">{meta.description}</p>
              </div>
              <div className="mt-3 space-y-1">
                <InfoRow label="Audience size" value={formatNumber(campaign.audienceSize)} />
                <InfoRow label="Reached" value={campaign.metrics.reach ? formatNumber(campaign.metrics.reach) : '—'} />
                <InfoRow label="Budget used" value={formatCompactCurrency(campaign.budget)} />
              </div>
            </div>
          </Card>
        </div>
      </div>

      <DemoNote>
        This campaign uses simulated delivery and attribution. ORBITDESK does not connect to a real WhatsApp Business account, email
        provider or SMS gateway in this portfolio demo.
      </DemoNote>

      <CampaignFormDialog open={editOpen} onOpenChange={setEditOpen} campaign={campaign} />

      <ConfirmDialog
        open={launchOpen}
        onOpenChange={setLaunchOpen}
        title="Launch this simulated campaign?"
        description={`Demo delivery metrics will be generated for the ${campaign.segment} audience. No real messages are sent and no external provider is contacted.`}
        confirmLabel="Launch simulation"
        tone="primary"
        loading={launching}
        onConfirm={confirmLaunch}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete campaign?"
        description="This removes the campaign and its demo performance history. This action cannot be undone."
        confirmLabel="Delete campaign"
        onConfirm={() => {
          deleteCampaign(campaign.id)
          toast({ title: 'Campaign deleted', description: `${campaign.name} was removed.`, tone: 'info' })
          navigate('/campaigns')
        }}
      />
    </div>
  )
}
