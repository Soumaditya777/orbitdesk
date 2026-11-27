import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  Database,
  FlaskConical,
  PlugZap,
  RefreshCw,
  RotateCcw,
  Server,
  Store,
  Webhook,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { getErrorHelp, logTone } from '@/lib/integrations'
import type { Integration, IntegrationLog, IntegrationStatus } from '@/lib/types'
import { cn, formatDateTime, formatPercent, formatTime, relativeTime } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CopyButton,
  Dialog,
  DialogContent,
  DialogHeader,
  EmptyState,
  InfoRow,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
  useToast,
} from '@/components/ui'

const TYPE_ICON = {
  'REST API': Code2,
  Webhook: Webhook,
  POS: Store,
  'Customer Database': Database,
}

const CODE_STYLE = 'rounded-lg border border-line bg-slate-950 p-3 font-mono text-[10.5px] leading-relaxed text-slate-200 overflow-x-auto'

function statusCodeBadge(log: IntegrationLog) {
  return <Badge tone={logTone(log.statusCode, log.resolved)}>{log.statusCode}</Badge>
}

function IntegrationDialog({
  integration,
  initialLogId,
  onClose,
}: {
  integration: Integration | null
  initialLogId?: string
  onClose: () => void
}) {
  const { state, retryLog, simulateEvent, simulateFailure } = useStore()
  const { toast } = useToast()
  const [tab, setTab] = useState<'logs' | 'endpoints' | 'config'>('logs')
  const [logId, setLogId] = useState<string | undefined>(initialLogId)
  const [busy, setBusy] = useState<string | null>(null)
  const [logFilter, setLogFilter] = useState<'all' | 'errors'>('all')
  const [testing, setTesting] = useState(false)
  const client = state.clients.find((item) => item.id === integration?.clientId)
  const log = integration?.logs.find((item) => item.id === logId)
  const errorHelp = getErrorHelp(log?.errorCode)

  if (!integration) return null

  const logs = integration.logs.filter((item) => (logFilter === 'errors' ? item.statusCode >= 400 : true))
  const unresolved = integration.logs.filter((item) => item.statusCode >= 400 && !item.resolved)

  async function retry() {
    if (!log) return
    setBusy(log.id)
    await retryLog(integration!.id, log.id)
    setBusy(null)
    toast({ title: 'Event retried', description: `HTTP 200 returned. ${integration!.name} health recalculated.` })
  }

  function testConnection() {
    setTesting(true)
    window.setTimeout(() => {
      setTesting(false)
      toast({
        title: integration!.status === 'connected' ? 'Connection healthy' : 'Connection needs attention',
        description:
          integration!.status === 'connected'
            ? `${integration!.name} responded in ${integration!.latencyMs} ms. This is a simulated check.`
            : `${unresolved.length} unresolved error${unresolved.length === 1 ? '' : 's'} found. Inspect the logs before retrying.`,
        tone: integration!.status === 'connected' ? 'success' : 'warning',
      })
    }, 700)
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent size="xl" className="p-0">
        <div className="border-b border-line px-5 pb-3 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
            <div>
              <DialogHeader
                title={
                  <span className="flex items-center gap-2">
                    {integration.name}
                    <StatusBadge status={integration.status} />
                  </span>
                }
                description={`${client?.name ?? 'Client'} · ${integration.type} · ${integration.authType}`}
              />
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" icon={FlaskConical} loading={busy === 'event'} onClick={async () => {
                setBusy('event')
                await simulateEvent(integration.id)
                setBusy(null)
                toast({ title: 'Demo event delivered', description: 'A simulated event was added to the log. No external system was contacted.', tone: 'info' })
              }}>
                Simulate event
              </Button>
              <Button variant="outline" size="sm" icon={AlertTriangle} loading={busy === 'failure'} onClick={async () => {
                setBusy('failure')
                await simulateFailure(integration.id)
                setBusy(null)
                toast({ title: 'Failure simulated', description: 'A demo error was injected. Open the latest log to troubleshoot and retry.', tone: 'warning' })
              }}>
                Simulate failure
              </Button>
              <Button variant="outline" size="sm" icon={Wifi} loading={testing} onClick={testConnection}>
                Test connection
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabBar
              tabs={[
                { value: 'logs', label: 'Request logs', count: integration.logs.length },
                { value: 'endpoints', label: 'Endpoints', count: integration.endpoints.length },
                { value: 'config', label: 'Configuration' },
              ]}
              value={tab}
              onChange={(value) => {
                setTab(value)
                setLogId(undefined)
              }}
            />
            <div className="flex items-center gap-3 text-[10.5px] text-muted">
              <span>Uptime <b className="text-ink">{integration.uptime.toFixed(2)}%</b></span>
              <span>Latency <b className="text-ink">{integration.latencyMs} ms</b></span>
              <span>Last sync <b className="text-ink">{relativeTime(integration.lastSyncAt)}</b></span>
            </div>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-5">
          {log ? (
            <div>
              <button onClick={() => setLogId(undefined)} className="mb-3 inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-ink">
                ← Back to logs
              </button>
              <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral" className="font-mono">{log.method}</Badge>
                    <span className="font-mono text-[11px] text-ink-soft">{log.path}</span>
                    {statusCodeBadge(log)}
                    <span className="text-[10.5px] text-faint">{log.latencyMs} ms</span>
                    {log.resolved ? <Badge tone="success">Resolved</Badge> : <Badge tone="warning">Unresolved</Badge>}
                  </div>
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-slate-50/60 p-3 text-[11px] sm:grid-cols-4">
                    <div><p className="text-[9.5px] uppercase tracking-wide text-faint">Event</p><p className="mt-0.5 font-mono text-[10.5px] text-ink">{log.event}</p></div>
                    <div><p className="text-[9.5px] uppercase tracking-wide text-faint">Timestamp</p><p className="mt-0.5 text-ink">{formatDateTime(log.at)}</p></div>
                    <div><p className="text-[9.5px] uppercase tracking-wide text-faint">Attempts</p><p className="mt-0.5 text-ink">{log.attempts}</p></div>
                    <div><p className="text-[9.5px] uppercase tracking-wide text-faint">Retryable</p><p className="mt-0.5 text-ink">{log.retryable ? 'Yes' : 'After payload fix'}</p></div>
                  </div>
                  {log.errorCode ? (
                    <div className="rounded-lg border border-red-200 bg-danger-soft/50 p-3">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-danger">
                        <XCircle className="h-3.5 w-3.5" /> {log.errorCode}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{log.errorMessage}</p>
                    </div>
                  ) : null}
                  {log.requestBody ? (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Request body</p>
                      <pre className={CODE_STYLE}>{log.requestBody}</pre>
                    </div>
                  ) : null}
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Response body</p>
                    <pre className={CODE_STYLE}>{log.responseBody}</pre>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="rounded-lg border border-line p-3.5">
                    <p className="text-[11px] font-semibold text-ink">Troubleshooting guidance</p>
                    {errorHelp ? (
                      <>
                        <p className="mt-1 text-[10.5px] font-medium text-danger">{errorHelp.title}</p>
                        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{errorHelp.summary}</p>
                        <p className="mt-2.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">Likely causes</p>
                        <ul className="mt-1 space-y-1">
                          {errorHelp.causes.map((cause) => (
                            <li key={cause} className="flex gap-1.5 text-[10.5px] leading-relaxed text-ink-soft"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-400" />{cause}</li>
                          ))}
                        </ul>
                        <p className="mt-2.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">Resolution steps</p>
                        <ol className="mt-1 space-y-1">
                          {errorHelp.steps.map((step, index) => (
                            <li key={step} className="flex gap-1.5 text-[10.5px] leading-relaxed text-ink-soft"><span className="font-semibold text-brand">{index + 1}.</span>{step}</li>
                          ))}
                        </ol>
                      </>
                    ) : (
                      <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                        This event returned a successful response. No remediation is required. If the client reports missing data, compare the request_id with the upstream audit trail.
                      </p>
                    )}
                  </div>
                  {!log.resolved && log.statusCode >= 400 ? (
                    <Button className="w-full" icon={RotateCcw} loading={busy === log.id} onClick={retry}>
                      Retry event
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-success-soft px-3 py-2.5 text-[10.5px] text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Event resolved successfully
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'logs' ? (
            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[11px] text-muted">Inspect request and response payloads. All events are fictional demo data.</p>
                <Select value={logFilter} onChange={(event) => setLogFilter(event.target.value as 'all' | 'errors')} className="w-32">
                  <option value="all">All logs</option>
                  <option value="errors">Errors only</option>
                </Select>
              </div>
              <div className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="bg-slate-50/70">
                    <tr className="text-[9.5px] uppercase tracking-[0.06em] text-faint">
                      <th className="px-3 py-2 font-medium">Time</th>
                      <th className="px-3 py-2 font-medium">Request</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Event</th>
                      <th className="px-3 py-2 font-medium">Latency</th>
                      <th className="px-3 py-2 font-medium">State</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {logs.map((item) => (
                      <tr key={item.id} className="cursor-pointer text-[10.5px] hover:bg-slate-50" onClick={() => setLogId(item.id)}>
                        <td className="whitespace-nowrap px-3 py-2 text-muted">{formatTime(item.at)}<p className="text-[9px] text-faint">{formatDateTime(item.at).split(',')[0]}</p></td>
                        <td className="px-3 py-2"><span className="font-mono text-[9.5px] text-faint">{item.method}</span> <span className="font-mono text-ink-soft">{item.path}</span></td>
                        <td className="px-3 py-2">{statusCodeBadge(item)}</td>
                        <td className="px-3 py-2 font-mono text-[9.5px] text-ink-soft">{item.event}</td>
                        <td className="px-3 py-2 tabular-nums text-muted">{item.latencyMs} ms</td>
                        <td className="px-3 py-2">{item.resolved ? <span className="text-success">Resolved</span> : <span className="font-medium text-danger">Unresolved</span>}</td>
                        <td className="px-3 py-2 text-right"><ChevronRight className="ml-auto h-3 w-3 text-faint" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'endpoints' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-line bg-slate-50 px-3 py-2.5">
                <Server className="h-3.5 w-3.5 text-muted" />
                <code className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-ink">{integration.endpoint}</code>
                <CopyButton value={integration.endpoint} />
              </div>
              {integration.endpoints.map((endpoint) => (
                <div key={`${endpoint.method}-${endpoint.path}`} className="flex items-start gap-3 rounded-lg border border-line p-3">
                  <Badge tone={endpoint.method === 'GET' ? 'info' : endpoint.method === 'POST' ? 'success' : 'warning'} className="font-mono">
                    {endpoint.method}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] text-ink">{endpoint.path}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">{endpoint.description}</p>
                  </div>
                  <CopyButton value={integration.endpoint + endpoint.path} label="" />
                </div>
              ))}
              <p className="text-[10px] text-faint">Endpoints are illustrative. No live API is exposed by this demo.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-line px-4 py-1">
                <InfoRow label="Integration" value={integration.name} />
                <InfoRow label="Type" value={integration.type} />
                <InfoRow label="Client" value={client?.name ?? '—'} />
                <InfoRow label="Auth method" value={integration.authType} />
                <InfoRow label="Status" value={<StatusBadge status={integration.status} />} />
                <InfoRow label="Uptime (30d)" value={formatPercent(integration.uptime, 2)} />
              </div>
              <div className="rounded-lg border border-line px-4 py-1">
                <InfoRow label="Base endpoint" value={<span className="break-all font-mono text-[10px]">{integration.endpoint}</span>} />
                <InfoRow label="Avg latency" value={`${integration.latencyMs} ms`} />
                <InfoRow label="Last successful sync" value={formatDateTime(integration.lastSyncAt)} />
                <InfoRow label="Unresolved errors" value={unresolved.length} />
                <InfoRow label="Total logs" value={integration.logs.length} />
                <InfoRow label="Environment" value="Demo sandbox" />
              </div>
              <div className="sm:col-span-2 rounded-lg border border-dashed border-line-strong bg-slate-50/60 p-3 text-[10.5px] leading-relaxed text-muted">
                This connector is a realistic simulation. Requests, responses and errors are seeded demo data and can be retried or
                regenerated without affecting any real retail system.
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function IntegrationsPage() {
  const { state, selectedClientId, retryLog, simulateEvent, simulateFailure } = useStore()
  const { toast } = useToast()
  const [status, setStatus] = useState<'all' | IntegrationStatus>('all')
  const [type, setType] = useState<'all' | Integration['type']>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [openLogId, setOpenLogId] = useState<string | undefined>()
  const [busy, setBusy] = useState<string | null>(null)

  const scoped = state.integrations.filter(
    (integration) => selectedClientId === 'all' || integration.clientId === selectedClientId,
  )
  const filtered = scoped.filter(
    (integration) =>
      (status === 'all' || integration.status === status) &&
      (type === 'all' || integration.type === type),
  )
  const counts = {
    all: scoped.length,
    connected: scoped.filter((integration) => integration.status === 'connected').length,
    warning: scoped.filter((integration) => integration.status === 'warning').length,
    failed: scoped.filter((integration) => integration.status === 'failed').length,
  }
  const health = scoped.length
    ? (scoped.filter((integration) => integration.status === 'connected').length / scoped.length) * 100
    : 0
  const unresolved = useMemo(
    () =>
      scoped
        .flatMap((integration) =>
          integration.logs
            .filter((log) => log.statusCode >= 400 && !log.resolved)
            .map((log) => ({ integration, log })),
        )
        .sort((a, b) => new Date(b.log.at).getTime() - new Date(a.log.at).getTime())
        .slice(0, 6),
    [scoped],
  )
  const openIntegration = state.integrations.find((integration) => integration.id === openId) ?? null

  async function quickRetry(integration: Integration, log: IntegrationLog) {
    setBusy(log.id)
    await retryLog(integration.id, log.id)
    setBusy(null)
    toast({ title: 'Event retried', description: `${integration.name} returned HTTP 200. Connector health recalculated.` })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Integration monitoring"
        title="Connector health & troubleshooting"
        description="Inspect API traffic, simulate webhook events, inject failures and resolve errors with practical guidance. This is a fully local demo sandbox."
        actions={
          <Select value={type} onChange={(event) => setType(event.target.value as typeof type)} className="w-44">
            <option value="all">All connector types</option>
            <option value="REST API">REST API</option>
            <option value="Webhook">Webhook</option>
            <option value="POS">POS</option>
            <option value="Customer Database">Customer Database</option>
          </Select>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Workspace health', value: `${health.toFixed(0)}%`, hint: 'Connected connectors', tone: health >= 75 ? 'text-success' : 'text-warning' },
          { label: 'Connected', value: String(counts.connected), hint: 'Healthy and syncing', tone: 'text-success' },
          { label: 'Warnings', value: String(counts.warning), hint: 'Rate limits or validation', tone: 'text-warning' },
          { label: 'Failed', value: String(counts.failed), hint: 'Need intervention', tone: 'text-danger' },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">{stat.label}</p>
            <p className={cn('mt-1.5 text-[21px] font-semibold tracking-[-0.02em] tabular-nums', stat.tone)}>{stat.value}</p>
            <p className="mt-0.5 text-[10.5px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabBar
          tabs={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'connected', label: 'Connected', count: counts.connected },
            { value: 'warning', label: 'Warning', count: counts.warning },
            { value: 'failed', label: 'Failed', count: counts.failed },
          ]}
          value={status}
          onChange={(value) => setStatus(value as typeof status)}
        />
        <p className="text-[10.5px] text-faint">
          Showing {filtered.length} connector{filtered.length === 1 ? '' : 's'} · scope:{' '}
          {selectedClientId === 'all' ? 'all clients' : state.clients.find((client) => client.id === selectedClientId)?.name}
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState icon={PlugZap} title="No connectors in this view" description="Adjust the status or connector type filter to see more integrations." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {filtered.map((integration) => {
            const Icon = TYPE_ICON[integration.type]
            const client = state.clients.find((item) => item.id === integration.clientId)
            const latestError = integration.logs.find((log) => log.statusCode >= 400 && !log.resolved)
            return (
              <Card key={integration.id} className="flex flex-col p-4 transition-shadow hover:shadow-lift">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-slate-50 text-slate-500">
                    <Icon className="h-4 w-4" />
                  </span>
                  <StatusBadge status={integration.status} />
                </div>
                <h3 className="mt-2.5 text-[12.5px] font-semibold leading-tight text-ink">{integration.name}</h3>
                <p className="mt-0.5 text-[10px] text-muted">{client?.name} · {integration.type}</p>
                <div className="mt-2 flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1">
                  <code className="min-w-0 flex-1 truncate font-mono text-[9.5px] text-slate-500">{integration.endpoint}</code>
                  <CopyButton value={integration.endpoint} label="" />
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                  <div><p className="text-faint">Uptime</p><p className="font-semibold tabular-nums text-ink">{integration.uptime.toFixed(2)}%</p></div>
                  <div><p className="text-faint">Latency</p><p className="font-semibold tabular-nums text-ink">{integration.latencyMs} ms</p></div>
                  <div><p className="text-faint">Last sync</p><p className="font-medium text-ink">{relativeTime(integration.lastSyncAt)}</p></div>
                  <div><p className="text-faint">Logs</p><p className="font-semibold tabular-nums text-ink">{integration.logs.length}</p></div>
                </div>
                {latestError ? (
                  <div className="mt-2.5 flex items-start gap-1.5 rounded-md border border-amber-200 bg-warning-soft/70 px-2 py-1.5">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-warning" />
                    <p className="text-[9.5px] leading-snug text-warning"><b>{latestError.errorCode}</b> · {latestError.statusCode}</p>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-emerald-200/60 bg-success-soft/60 px-2 py-1.5 text-[9.5px] text-success">
                    <CheckCircle2 className="h-3 w-3" /> No unresolved errors
                  </div>
                )}
                <div className="mt-auto flex items-center gap-1 border-t border-line pt-2.5">
                  <Button
                    variant="subtle"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setOpenId(integration.id)
                      setOpenLogId(undefined)
                    }}
                  >
                    Inspect
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Simulate event"
                    loading={busy === `${integration.id}-event`}
                    onClick={async () => {
                      setBusy(`${integration.id}-event`)
                      await simulateEvent(integration.id)
                      setBusy(null)
                      toast({ title: 'Demo event delivered', description: `${integration.name} accepted a simulated event.`, tone: 'info' })
                    }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Simulate failure"
                    loading={busy === `${integration.id}-fail`}
                    onClick={async () => {
                      setBusy(`${integration.id}-fail`)
                      await simulateFailure(integration.id)
                      setBusy(null)
                      toast({ title: 'Failure simulated', description: `A demo error was injected into ${integration.name}.`, tone: 'warning' })
                    }}
                  >
                    <WifiOff className="h-3.5 w-3.5 text-warning" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card>
        <CardHeader
          title="Unresolved events"
          description="Failed requests waiting for review or replay"
          action={<Badge tone={unresolved.length ? 'warning' : 'success'}>{unresolved.length ? `${unresolved.length} open` : 'All clear'}</Badge>}
        />
        {unresolved.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No unresolved errors"
            description="Every connector is healthy. Simulate a failure from any integration card to explore the troubleshooting workflow."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-[0.06em] text-faint">
                  <th className="px-4 py-2.5 font-medium">When</th>
                  <th className="px-3 py-2.5 font-medium">Connector</th>
                  <th className="px-3 py-2.5 font-medium">Event</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Error</th>
                  <th className="px-3 py-2.5 font-medium">Attempts</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {unresolved.map(({ integration, log }) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-[10.5px] text-muted">{relativeTime(log.at)}</td>
                    <td className="px-3 py-2.5 text-[11px] text-ink">{integration.name}<p className="text-[9.5px] text-faint">{state.clients.find((client) => client.id === integration.clientId)?.name}</p></td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-ink-soft">{log.event}</td>
                    <td className="px-3 py-2.5">{statusCodeBadge(log)}</td>
                    <td className="px-3 py-2.5"><span className="font-mono text-[9.5px] font-semibold text-danger">{log.errorCode}</span><p className="max-w-[220px] truncate text-[9.5px] text-muted">{log.errorMessage}</p></td>
                    <td className="px-3 py-2.5 text-[10.5px] tabular-nums text-muted">{log.attempts}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={RotateCcw}
                          loading={busy === log.id}
                          onClick={() => quickRetry(integration, log)}
                        >
                          Retry
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Inspect event"
                          onClick={() => {
                            setOpenId(integration.id)
                            setOpenLogId(log.id)
                          }}
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-dashed border-line-strong bg-slate-50/60 p-3.5">
        <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
        <p className="text-[10.5px] leading-relaxed text-muted">
          <b className="text-ink-soft">How this demo works:</b> connectors, logs and errors are seeded fictional data. Simulating a
          webhook or failure creates a new log entry; retrying updates the event and recalculates connector health. No external API is
          called. Use <RefreshCw className="mx-0.5 inline h-3 w-3" /> retry on unresolved rows to see the full resolution loop.
        </p>
      </div>

      <IntegrationDialog
        key={`${openId}-${openLogId ?? 'logs'}`}
        integration={openIntegration}
        initialLogId={openLogId}
        onClose={() => {
          setOpenId(null)
          setOpenLogId(undefined)
        }}
      />
    </div>
  )
}
