import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  LifeBuoy,
  Mail,
  MapPin,
  Megaphone,
  Pause,
  Pencil,
  Phone,
  Play,
  PlugZap,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { clientProgress } from '@/lib/analytics'
import { getCustomerStats } from '@/lib/segments'
import type { StageId } from '@/lib/types'
import { cn, formatCompactCurrency, formatCurrency, formatDate, formatDateTime, formatNumber, relativeTime } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  InfoRow,
  PageHeader,
  Progress,
  StatusBadge,
  TabBar,
  Avatar,
  useToast,
} from '@/components/ui'
import { ClientFormDialog } from './Clients'

const activityIcon = {
  campaign: Megaphone,
  integration: PlugZap,
  support: LifeBuoy,
  onboarding: CheckCircle2,
  client: Building2,
  customer: Users,
  settings: Activity,
}

export function ClientDetailPage() {
  const { clientId } = useParams()
  const { state, toggleTask, setClientStatus } = useStore()
  const { toast } = useToast()
  const client = state.clients.find((item) => item.id === clientId)
  const [tab, setTab] = useState<'onboarding' | 'activity'>('onboarding')
  const [selectedStage, setSelectedStage] = useState<StageId | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const progress = useMemo(() => (client ? clientProgress(client) : null), [client])
  const metrics = useMemo(() => {
    if (!client) return null
    const orders = state.orders.filter((order) => order.clientId === client.id)
    const customers = state.customers.filter((customer) => customer.clientId === client.id)
    const stats = customers.map((customer) => getCustomerStats(customer, orders))
    const revenue = orders.reduce((sum, order) => sum + order.amount, 0)
    return {
      customers: customers.length,
      revenue,
      aov: orders.length ? revenue / orders.length : 0,
      vip: stats.filter((stat) => stat.segment === 'VIP').length,
      campaigns: state.campaigns.filter((campaign) => campaign.clientId === client.id),
      openTickets: state.tickets.filter((ticket) => ticket.clientId === client.id && ticket.status !== 'Resolved').length,
      integrations: state.integrations.filter((integration) => integration.clientId === client.id),
      activity: state.activity.filter((entry) => entry.clientId === client.id),
    }
  }, [client, state])

  if (!client || !progress || !metrics) {
    return (
      <Card>
        <EmptyState
          icon={Building2}
          title="Client not found"
          description="This implementation workspace does not exist or was removed."
          action={
            <Link to="/clients">
              <Button variant="outline" icon={ArrowLeft}>
                Back to clients
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const defaultStage = client.onboarding.find((stage) => !stage.tasks.every((task) => task.done)) ?? client.onboarding[0]
  const activeStage = client.onboarding.find((stage) => stage.id === selectedStage) ?? defaultStage
  const activeStageIndex = client.onboarding.findIndex((stage) => stage.id === activeStage.id)
  const stageDone = activeStage.tasks.filter((task) => task.done).length
  const integrationAlerts = metrics.integrations.filter((integration) => integration.status !== 'connected').length
  const nextStage = client.onboarding[activeStageIndex + 1]

  return (
    <div className="space-y-5 animate-fade-in">
      <Link to="/clients" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" />
        All clients
      </Link>

      <PageHeader
        eyebrow="Implementation workspace"
        title={
          <span className="flex items-center gap-3">
            <Avatar initials={client.initials} color={client.brandColor} size="lg" />
            <span>
              {client.name}
              <span className="ml-2 align-middle">
                <StatusBadge status={client.status} />
              </span>
            </span>
          </span>
        }
        description={`${client.industry} · ${client.tier} · ${client.locations.length} locations · ${client.timezone}`}
        actions={
          <>
            <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>
              Edit profile
            </Button>
            <Button
              variant={client.status === 'Paused' ? 'primary' : 'outline'}
              size="sm"
              icon={client.status === 'Paused' ? Play : Pause}
              onClick={() => setConfirmOpen(true)}
            >
              {client.status === 'Paused' ? 'Resume workspace' : 'Pause workspace'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: 'Onboarding',
            value: `${progress.percent}%`,
            hint: `${progress.stagesComplete}/5 stages complete`,
            icon: ShieldCheck,
          },
          { label: 'Monthly retainer', value: formatCompactCurrency(client.mrr), hint: 'Demo commercial value', icon: Wallet },
          { label: 'Customers', value: formatNumber(metrics.customers), hint: `${metrics.vip} VIP profiles`, icon: Users },
          { label: 'Lifetime revenue', value: formatCompactCurrency(metrics.revenue), hint: `${formatCurrency(metrics.aov)} AOV`, icon: Activity },
          { label: 'Open tickets', value: String(metrics.openTickets), hint: `${integrationAlerts} integration alerts`, icon: LifeBuoy },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">{stat.label}</p>
              <stat.icon className="h-3.5 w-3.5 text-faint" />
            </div>
            <p className="mt-1.5 text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">{stat.value}</p>
            <p className="mt-1 text-[10px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-line px-4 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <TabBar
              variant="underline"
              tabs={[
                { value: 'onboarding', label: 'Onboarding workflow' },
                { value: 'activity', label: 'Activity history', count: metrics.activity.length },
              ]}
              value={tab}
              onChange={setTab}
              className="border-b-0"
            />
            <p className="pb-2 text-[10.5px] text-faint sm:pb-0">
              {progress.done}/{progress.total} tasks complete
            </p>
          </div>

          {tab === 'onboarding' ? (
            <div className="p-4 sm:p-5">
              <div className="mb-4 rounded-lg border border-line bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold text-ink">Implementation progress</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {progress.percent === 100
                        ? 'All stages complete — this workspace is live.'
                        : `Complete the open checklist items to unlock go-live. ${progress.total - progress.done} tasks remaining.`}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-ink">{progress.percent}%</span>
                </div>
                <Progress
                  value={progress.percent}
                  className="mt-2"
                  tone={progress.percent === 100 ? 'success' : 'brand'}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-[220px_1fr]">
                <div className="space-y-1">
                  {client.onboarding.map((stage, index) => {
                    const complete = stage.tasks.every((task) => task.done)
                    const started = stage.tasks.some((task) => task.done)
                    const selected = stage.id === activeStage.id
                    return (
                      <button
                        key={stage.id}
                        onClick={() => setSelectedStage(stage.id)}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2.5 text-left transition-all',
                          selected
                            ? 'border-brand-line bg-brand-soft/60'
                            : 'border-transparent hover:border-line hover:bg-slate-50',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9.5px] font-semibold',
                            complete
                              ? 'border-success bg-success text-white'
                              : selected
                                ? 'border-brand bg-white text-brand'
                                : 'border-slate-300 bg-white text-slate-400',
                          )}
                        >
                          {complete ? <CheckCircle2 className="h-3.5 w-3.5" /> : index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn('block text-[11.5px] font-medium', selected ? 'text-ink' : 'text-ink-soft')}>
                            {stage.title}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-faint">
                            {complete ? (
                              <>
                                <CheckCircle2 className="h-2.5 w-2.5 text-success" /> Complete
                              </>
                            ) : started ? (
                              <>
                                <Clock className="h-2.5 w-2.5 text-warning" /> In progress
                              </>
                            ) : (
                              <>
                                <Circle className="h-2.5 w-2.5" /> Not started
                              </>
                            )}
                            <span>· {stage.tasks.filter((task) => task.done).length}/{stage.tasks.length}</span>
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="rounded-lg border border-line">
                  <div className="border-b border-line p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-brand">
                          Stage {activeStageIndex + 1} of 5
                        </p>
                        <h3 className="mt-0.5 text-[14px] font-semibold text-ink">{activeStage.title}</h3>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{activeStage.description}</p>
                      </div>
                      <Badge tone={stageDone === activeStage.tasks.length ? 'success' : stageDone > 0 ? 'warning' : 'neutral'} dot>
                        {stageDone === activeStage.tasks.length ? 'Complete' : stageDone > 0 ? 'In progress' : 'Not started'}
                      </Badge>
                    </div>
                    {activeStage.completedAt ? (
                      <p className="mt-2 flex items-center gap-1 text-[10px] text-faint">
                        <CalendarDays className="h-3 w-3" /> Completed {formatDate(activeStage.completedAt, 'day')}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1 p-3">
                    {activeStage.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={cn(
                          'rounded-md px-2 py-1.5 transition-colors hover:bg-slate-50',
                          task.done && 'bg-emerald-50/40',
                        )}
                      >
                        <Checkbox
                          checked={task.done}
                          onChange={() => {
                            toggleTask(client.id, activeStage.id, task.id)
                            if (!task.done) {
                              toast({
                                title: 'Checklist updated',
                                description: 'Onboarding progress saved to the demo workspace.',
                                tone: 'success',
                              })
                            }
                          }}
                          label={
                            <span className={task.done ? 'text-muted line-through decoration-slate-300' : ''}>{task.label}</span>
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line px-3.5 py-2.5">
                    <p className="text-[10px] text-faint">
                      {stageDone}/{activeStage.tasks.length} complete
                    </p>
                    {nextStage ? (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedStage(nextStage.id)}>
                        Next stage <ArrowRight className="h-3 w-3" />
                      </Button>
                    ) : (
                      <span className="text-[10px] font-medium text-success">Final stage</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {metrics.activity.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No activity yet"
                  description="Implementation events will appear here as the workspace is configured."
                />
              ) : (
                metrics.activity.map((entry) => {
                  const Icon = activityIcon[entry.type] ?? Activity
                  return (
                    <div key={entry.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-slate-50 text-slate-500">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-ink">{entry.title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{entry.description}</p>
                        <p className="mt-1 text-[10px] text-faint">
                          {entry.actor} · {formatDateTime(entry.at)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-faint">{relativeTime(entry.at)}</span>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Client profile" description="Primary commercial and contact record" />
            <div className="divide-y divide-line px-4 py-1">
              <InfoRow label="Brand" value={client.brand} />
              <InfoRow label="Industry" value={client.industry} />
              <InfoRow label="Tier" value={client.tier} />
              <InfoRow label="Primary contact" value={client.contactName} />
              <InfoRow
                label="Email"
                value={
                  <a href={`mailto:${client.contactEmail}`} className="inline-flex items-center gap-1 text-brand hover:underline">
                    <Mail className="h-3 w-3" /> {client.contactEmail}
                  </a>
                }
              />
              <InfoRow
                label="Phone"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-faint" /> {client.contactPhone}
                  </span>
                }
              />
              <InfoRow label="Timezone" value={client.timezone} />
              <InfoRow label="Client since" value={formatDate(client.createdAt)} />
            </div>
            <div className="border-t border-line px-4 py-3">
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Locations</p>
              <div className="flex flex-wrap gap-1.5">
                {client.locations.map((location) => (
                  <span key={location} className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-[10px] text-ink-soft">
                    <MapPin className="h-2.5 w-2.5 text-faint" /> {location}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Delivery health" description="Live operational signals" />
            <div className="space-y-3 p-4">
              <Link to="/integrations" className="flex items-center justify-between rounded-md px-1 py-0.5 hover:bg-slate-50">
                <span className="flex items-center gap-2 text-[11.5px] text-ink-soft">
                  <PlugZap className="h-3.5 w-3.5 text-muted" /> Integrations
                </span>
                <span className={cn('text-[11px] font-semibold', integrationAlerts ? 'text-warning' : 'text-success')}>
                  {integrationAlerts ? `${integrationAlerts} alert${integrationAlerts > 1 ? 's' : ''}` : 'Healthy'}
                </span>
              </Link>
              <Link to="/campaigns" className="flex items-center justify-between rounded-md px-1 py-0.5 hover:bg-slate-50">
                <span className="flex items-center gap-2 text-[11.5px] text-ink-soft">
                  <Megaphone className="h-3.5 w-3.5 text-muted" /> Campaigns
                </span>
                <span className="text-[11px] font-semibold text-ink">
                  {metrics.campaigns.filter((campaign) => campaign.status === 'Active').length} active
                </span>
              </Link>
              <Link to="/support" className="flex items-center justify-between rounded-md px-1 py-0.5 hover:bg-slate-50">
                <span className="flex items-center gap-2 text-[11.5px] text-ink-soft">
                  <LifeBuoy className="h-3.5 w-3.5 text-muted" /> Support
                </span>
                <span className={cn('text-[11px] font-semibold', metrics.openTickets ? 'text-warning' : 'text-success')}>
                  {metrics.openTickets ? `${metrics.openTickets} open` : 'No open tickets'}
                </span>
              </Link>
              <div className="flex items-center justify-between rounded-md px-1 py-0.5">
                <span className="flex items-center gap-2 text-[11.5px] text-ink-soft">
                  <Users className="h-3.5 w-3.5 text-muted" /> Customers
                </span>
                <span className="text-[11px] font-semibold text-ink">{formatNumber(metrics.customers)}</span>
              </div>
            </div>
          </Card>

          <div className="rounded-xl border border-dashed border-line-strong bg-slate-50/60 p-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-soft">
              <Clock className="h-3 w-3" /> Demo implementation
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              Checklist changes save instantly to localStorage. Completing all five stages marks the workspace Live.
            </p>
          </div>
        </div>
      </div>

      <ClientFormDialog open={editOpen} onOpenChange={setEditOpen} client={client} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={client.status === 'Paused' ? 'Resume this workspace?' : 'Pause this workspace?'}
        description={
          client.status === 'Paused'
            ? `${client.name} will return to active implementation. Campaigns and integrations remain unchanged in this demo.`
            : `${client.name} will be marked Paused. You can resume the workspace at any time.`
        }
        confirmLabel={client.status === 'Paused' ? 'Resume workspace' : 'Pause workspace'}
        tone={client.status === 'Paused' ? 'primary' : 'danger'}
        onConfirm={() => {
          const nextStatus = client.status === 'Paused' ? (progress.percent === 100 ? 'Live' : 'Onboarding') : 'Paused'
          setClientStatus(client.id, nextStatus)
          setConfirmOpen(false)
          toast({ title: `Workspace ${nextStatus === 'Paused' ? 'paused' : 'resumed'}`, description: `${client.name} is now ${nextStatus}.` })
        }}
      />
    </div>
  )
}
