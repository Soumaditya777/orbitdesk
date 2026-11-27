import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Mail,
  Megaphone,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Search,
  Smartphone,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { campaignRoi } from '@/lib/analytics'
import { getCustomerStats } from '@/lib/segments'
import type { Campaign, CampaignObjective, CampaignStatus, Channel, Segment } from '@/lib/types'
import { cn, formatCompactCurrency, formatCompactNumber, formatDate, formatNumber } from '@/lib/utils'
import {
  Button,
  Card,
  ConfirmDialog,
  DemoNote,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  SegmentBadge,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
  useToast,
} from '@/components/ui'

export const CHANNEL_ICONS = {
  WhatsApp: MessageCircle,
  Email: Mail,
  SMS: Smartphone,
}

const SEGMENTS: Segment[] = ['VIP', 'Loyal', 'New', 'At Risk', 'Dormant']
const OBJECTIVES: CampaignObjective[] = ['Retention', 'Win-back', 'Acquisition', 'Upsell', 'Loyalty']
type StatusFilter = 'All' | CampaignStatus

interface CampaignForm {
  clientId: string
  name: string
  channel: Channel
  objective: CampaignObjective
  segment: Segment
  budget: string
  offer: string
  notes: string
  status: 'Draft' | 'Scheduled'
  scheduledAt: string
}

function defaultSchedule() {
  const date = new Date()
  date.setDate(date.getDate() + 2)
  date.setHours(10, 0, 0, 0)
  return date.toISOString().slice(0, 16)
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
  initialClientId,
  initialSegment,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign?: Campaign
  initialClientId?: string
  initialSegment?: Segment
}) {
  const { state, createCampaign, updateCampaign } = useStore()
  const { toast } = useToast()
  const navigate = useNavigate()
  const firstClient = state.clients[0]?.id ?? ''
  const [form, setForm] = useState<CampaignForm>({
    clientId: initialClientId ?? firstClient,
    name: '',
    channel: 'WhatsApp',
    objective: 'Retention',
    segment: initialSegment ?? 'Loyal',
    budget: '25000',
    offer: '',
    notes: '',
    status: 'Draft',
    scheduledAt: defaultSchedule(),
  })
  const [errors, setErrors] = useState<Partial<Record<keyof CampaignForm, string>>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (campaign) {
      setForm({
        clientId: campaign.clientId,
        name: campaign.name,
        channel: campaign.channel,
        objective: campaign.objective,
        segment: campaign.segment,
        budget: String(campaign.budget),
        offer: campaign.offer,
        notes: campaign.notes,
        status: campaign.status === 'Scheduled' ? 'Scheduled' : 'Draft',
        scheduledAt: campaign.scheduledAt ? new Date(campaign.scheduledAt).toISOString().slice(0, 16) : defaultSchedule(),
      })
    } else {
      setForm({
        clientId: initialClientId ?? firstClient,
        name: '',
        channel: 'WhatsApp',
        objective: 'Retention',
        segment: initialSegment ?? 'Loyal',
        budget: '25000',
        offer: '',
        notes: '',
        status: 'Draft',
        scheduledAt: defaultSchedule(),
      })
    }
  }, [open, campaign, initialClientId, initialSegment, firstClient])

  const audience = useMemo(() => {
    return state.customers.filter(
      (customer) =>
        customer.clientId === form.clientId &&
        getCustomerStats(customer, state.orders).segment === form.segment,
    ).length
  }, [state.customers, state.orders, form.clientId, form.segment])

  function set<K extends keyof CampaignForm>(key: K, value: CampaignForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function submit() {
    const nextErrors: Partial<Record<keyof CampaignForm, string>> = {}
    if (!form.name.trim()) nextErrors.name = 'Campaign name is required.'
    if (!form.offer.trim()) nextErrors.offer = 'Add the offer or message hook.'
    if (!form.clientId) nextErrors.clientId = 'Select a client.'
    if (!form.budget || Number(form.budget) <= 0) nextErrors.budget = 'Enter a budget above zero.'
    if (form.status === 'Scheduled' && new Date(form.scheduledAt).getTime() <= Date.now()) {
      nextErrors.scheduledAt = 'Choose a future date and time.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSaving(true)
    window.setTimeout(() => {
      if (campaign) {
        updateCampaign(campaign.id, {
          name: form.name.trim(),
          channel: form.channel,
          objective: form.objective,
          segment: form.segment,
          budget: Number(form.budget),
          offer: form.offer.trim(),
          notes: form.notes.trim(),
          status: campaign.status === 'Draft' || campaign.status === 'Scheduled' ? form.status : campaign.status,
          scheduledAt:
            campaign.status === 'Draft' || campaign.status === 'Scheduled'
              ? form.status === 'Scheduled'
                ? new Date(form.scheduledAt).toISOString()
                : undefined
              : campaign.scheduledAt,
        })
        toast({ title: 'Campaign updated', description: `${form.name} was saved.` })
        onOpenChange(false)
      } else {
        const created = createCampaign({
          clientId: form.clientId,
          name: form.name.trim(),
          channel: form.channel,
          objective: form.objective,
          segment: form.segment,
          budget: Number(form.budget),
          offer: form.offer.trim(),
          notes: form.notes.trim(),
          status: form.status,
          scheduledAt: form.status === 'Scheduled' ? new Date(form.scheduledAt).toISOString() : undefined,
        })
        toast({
          title: form.status === 'Scheduled' ? 'Campaign scheduled' : 'Draft campaign created',
          description: `${created.name} targets ${created.audienceSize} ${created.segment} customers. Demo execution only.`,
        })
        onOpenChange(false)
        navigate(`/campaigns/${created.id}`)
      }
      setSaving(false)
    }, 450)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader
          title={campaign ? 'Edit campaign' : 'Create campaign'}
          description="Configure the audience, offer and channel. Sending is simulated and clearly labelled as demo execution."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Campaign name" error={errors.name} className="sm:col-span-2">
            <Input value={form.name} onChange={(event) => set('name', event.target.value)} placeholder="e.g. Winter Edit — VIP early access" />
          </Field>
          <Field label="Client" error={errors.clientId}>
            <Select value={form.clientId} onChange={(event) => set('clientId', event.target.value)}>
              {state.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Channel">
            <Select value={form.channel} onChange={(event) => set('channel', event.target.value as Channel)}>
              {(['WhatsApp', 'Email', 'SMS'] as const).map((channel) => (
                <option key={channel} value={channel}>
                  {channel}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Audience segment">
            <Select value={form.segment} onChange={(event) => set('segment', event.target.value as Segment)}>
              {SEGMENTS.map((segment) => (
                <option key={segment} value={segment}>
                  {segment}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Objective">
            <Select value={form.objective} onChange={(event) => set('objective', event.target.value as CampaignObjective)}>
              {OBJECTIVES.map((objective) => (
                <option key={objective} value={objective}>
                  {objective}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Budget (INR)" error={errors.budget}>
            <Input type="number" min={0} value={form.budget} onChange={(event) => set('budget', event.target.value)} />
          </Field>
          <Field label="Save as">
            <Select value={form.status} onChange={(event) => set('status', event.target.value as 'Draft' | 'Scheduled')}>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
            </Select>
          </Field>
          {form.status === 'Scheduled' ? (
            <Field label="Scheduled send" error={errors.scheduledAt} className="sm:col-span-2">
              <Input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(event) => set('scheduledAt', event.target.value)}
              />
            </Field>
          ) : null}
          <Field label="Offer / message hook" error={errors.offer} className="sm:col-span-2">
            <Input value={form.offer} onChange={(event) => set('offer', event.target.value)} placeholder="e.g. 48-hour early access + complimentary styling" />
          </Field>
          <Field label="Internal notes" className="sm:col-span-2">
            <Textarea
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="Creative approvals, suppression rules, owner…"
              className="min-h-16"
            />
          </Field>
          <div className="sm:col-span-2 rounded-lg border border-line bg-slate-50/60 px-3 py-2.5">
            <p className="text-[11px] text-muted">
              Estimated audience{' '}
              <span className="font-semibold text-ink">{formatNumber(audience)} customers</span> · {form.segment} segment ·{' '}
              {state.clients.find((client) => client.id === form.clientId)?.name}
            </p>
            {audience === 0 ? (
              <p className="mt-1 text-[10.5px] font-medium text-warning">This segment has no customers. Choose another segment before launch.</p>
            ) : null}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {campaign ? 'Save changes' : form.status === 'Scheduled' ? 'Schedule campaign' : 'Save draft'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CampaignsPage() {
  const { state, selectedClientId, launchCampaign, completeCampaign, deleteCampaign } = useStore()
  const { toast } = useToast()
  const [params] = useSearchParams()
  const [status, setStatus] = useState<StatusFilter>('All')
  const [channel, setChannel] = useState<'All' | Channel>('All')
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Campaign | undefined>()
  const [launchTarget, setLaunchTarget] = useState<Campaign | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<Campaign | undefined>()
  const [busy, setBusy] = useState<string | null>(null)
  const initialSegment = params.get('segment') as Segment | null
  const initialClient = params.get('client') ?? undefined

  const scoped = state.campaigns.filter(
    (campaign) => selectedClientId === 'all' || campaign.clientId === selectedClientId,
  )
  const counts: Record<StatusFilter, number> = {
    All: scoped.length,
    Draft: scoped.filter((campaign) => campaign.status === 'Draft').length,
    Scheduled: scoped.filter((campaign) => campaign.status === 'Scheduled').length,
    Active: scoped.filter((campaign) => campaign.status === 'Active').length,
    Completed: scoped.filter((campaign) => campaign.status === 'Completed').length,
  }

  const filtered = scoped.filter((campaign) => {
    const matchesStatus = status === 'All' || campaign.status === status
    const matchesChannel = channel === 'All' || campaign.channel === channel
    const matchesQuery = !query.trim() || campaign.name.toLowerCase().includes(query.trim().toLowerCase())
    return matchesStatus && matchesChannel && matchesQuery
  })

  const sent = scoped.filter((campaign) => campaign.status === 'Active' || campaign.status === 'Completed')
  const revenue = sent.reduce((sum, campaign) => sum + campaign.metrics.revenue, 0)
  const budget = sent.reduce((sum, campaign) => sum + campaign.budget, 0)
  const conversions = sent.reduce((sum, campaign) => sum + campaign.metrics.conversions, 0)
  const reach = sent.reduce((sum, campaign) => sum + campaign.metrics.reach, 0)

  async function confirmLaunch() {
    if (!launchTarget) return
    setBusy(launchTarget.id)
    await launchCampaign(launchTarget.id)
    setBusy(null)
    toast({
      title: 'Simulated campaign launched',
      description: `${launchTarget.name} delivery was simulated. No real messages were sent.`,
    })
    setLaunchTarget(undefined)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Campaign management"
        title="Campaigns"
        description="Build segment-led campaigns across WhatsApp, Email and SMS. Metrics are simulated from the demo audience and clearly labelled — nothing leaves this browser."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            New campaign
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Attributed revenue', value: formatCompactCurrency(revenue), hint: `${formatCompactNumber(reach)} people reached`, icon: TrendingUp },
          { label: 'Blended ROI', value: `${budget ? (((revenue - budget) / budget) * 100).toFixed(0) : 0}%`, hint: `${formatCompactCurrency(budget)} budget deployed`, icon: Megaphone },
          { label: 'Conversions', value: formatCompactNumber(conversions), hint: 'Simulated demo outcomes', icon: CheckCircle2 },
          { label: 'Live now', value: String(counts.Active), hint: `${counts.Scheduled} scheduled · ${counts.Draft} drafts`, icon: Clock },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">{stat.label}</p>
              <stat.icon className="h-3.5 w-3.5 text-faint" />
            </div>
            <p className="mt-1.5 text-[21px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{stat.value}</p>
            <p className="mt-0.5 text-[10.5px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <TabBar
          tabs={(Object.keys(counts) as StatusFilter[]).map((key) => ({ value: key, label: key, count: counts[key] }))}
          value={status}
          onChange={setStatus}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search campaigns…" className="pl-8 sm:w-56" />
          </div>
          <Select value={channel} onChange={(event) => setChannel(event.target.value as 'All' | Channel)} className="sm:w-36">
            <option value="All">All channels</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Email">Email</option>
            <option value="SMS">SMS</option>
          </Select>
        </div>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No campaigns match this view"
            description="Try another status or channel, or create a new campaign for a lifecycle segment."
            action={
              <Button
                icon={Plus}
                onClick={() => {
                  setEditing(undefined)
                  setFormOpen(true)
                }}
              >
                New campaign
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-[0.06em] text-faint">
                  <th className="px-4 py-2.5 font-medium">Campaign</th>
                  <th className="px-3 py-2.5 font-medium">Client</th>
                  <th className="px-3 py-2.5 font-medium">Audience</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 text-right font-medium">Reach</th>
                  <th className="px-3 py-2.5 text-right font-medium">Conversions</th>
                  <th className="px-3 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-3 py-2.5 text-right font-medium">ROI</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((campaign) => {
                  const client = state.clients.find((item) => item.id === campaign.clientId)
                  const ChannelIcon = CHANNEL_ICONS[campaign.channel]
                  const roi = campaignRoi(campaign)
                  const canLaunch = campaign.status === 'Draft' || campaign.status === 'Scheduled'
                  return (
                    <tr key={campaign.id} className="group transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-slate-50 text-slate-500">
                            <ChannelIcon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <Link to={`/campaigns/${campaign.id}`} className="block max-w-[230px] truncate text-[12px] font-medium text-ink hover:text-brand">
                              {campaign.name}
                            </Link>
                            <p className="truncate text-[10px] text-muted">
                              {campaign.channel} · {campaign.objective} · {campaign.offer}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-ink-soft">{client?.name ?? '—'}</td>
                      <td className="px-3 py-2.5">
                        <SegmentBadge segment={campaign.segment} />
                        <p className="mt-0.5 text-[10px] text-faint">{formatNumber(campaign.audienceSize)} customers</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={campaign.status} />
                        {campaign.scheduledAt ? (
                          <p className="mt-0.5 text-[9.5px] text-faint">{formatDate(campaign.scheduledAt, 'day')}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-right text-[11px] tabular-nums text-ink-soft">
                        {campaign.metrics.reach ? formatCompactNumber(campaign.metrics.reach) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right text-[11px] tabular-nums text-ink-soft">
                        {campaign.metrics.conversions || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right text-[11.5px] font-semibold tabular-nums text-ink">
                        {campaign.metrics.revenue ? formatCompactCurrency(campaign.metrics.revenue) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {campaign.metrics.revenue ? (
                          <span className={cn('text-[11px] font-semibold tabular-nums', roi >= 0 ? 'text-success' : 'text-danger')}>
                            {roi.toFixed(0)}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-faint">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
                          {canLaunch ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Launch simulated campaign"
                              aria-label={`Launch ${campaign.name}`}
                              onClick={() => setLaunchTarget(campaign)}
                            >
                              <Play className="h-3.5 w-3.5 text-brand" />
                            </Button>
                          ) : null}
                          {campaign.status === 'Active' ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Complete campaign"
                              aria-label={`Complete ${campaign.name}`}
                              onClick={() => {
                                completeCampaign(campaign.id)
                                toast({ title: 'Campaign completed', description: 'Final demo metrics were recorded.' })
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit campaign"
                            aria-label={`Edit ${campaign.name}`}
                            onClick={() => {
                              setEditing(campaign)
                              setFormOpen(true)
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete campaign"
                            aria-label={`Delete ${campaign.name}`}
                            onClick={() => setDeleteTarget(campaign)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-danger" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <DemoNote>
        Campaign execution is simulated for this portfolio demo. Audience sizes, reach, opens, clicks, conversions and revenue are
        deterministic estimates from fictional customer and order data. No WhatsApp, email or SMS provider is contacted.
      </DemoNote>

      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editing}
        initialClientId={initialClient}
        initialSegment={initialSegment ?? undefined}
      />

      <ConfirmDialog
        open={Boolean(launchTarget)}
        onOpenChange={(open) => (!open ? setLaunchTarget(undefined) : null)}
        title="Launch this simulated campaign?"
        description={`${launchTarget?.name ?? 'This campaign'} will be marked Active and demo delivery metrics will be generated for the ${launchTarget?.segment ?? ''} audience. No real messages are sent.`}
        confirmLabel="Launch simulation"
        tone="primary"
        loading={busy === launchTarget?.id}
        onConfirm={confirmLaunch}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (!open ? setDeleteTarget(undefined) : null)}
        title="Delete campaign?"
        description={`${deleteTarget?.name ?? 'This campaign'} and its demo performance history will be removed from the workspace. This cannot be undone.`}
        confirmLabel="Delete campaign"
        onConfirm={() => {
          if (deleteTarget) {
            deleteCampaign(deleteTarget.id)
            toast({ title: 'Campaign deleted', description: `${deleteTarget.name} was removed.`, tone: 'info' })
          }
          setDeleteTarget(undefined)
        }}
      />
    </div>
  )
}
