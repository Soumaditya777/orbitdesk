import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  ActivityEntry,
  AppSettings,
  AppState,
  Campaign,
  CampaignObjective,
  CampaignStatus,
  Channel,
  Client,
  ClientStatus,
  Industry,
  Integration,
  IntegrationLog,
  Segment,
  Ticket,
  TicketPriority,
} from './types'
import { APP_VERSION, createOnboardingStages, createSeedState } from './seed'
import { getCustomerStats } from './segments'
import { initialsOf, sleep, uid } from './utils'

const STORAGE_KEY = 'orbitdesk.workspace.v4'
const CLIENT_KEY = 'orbitdesk.selected-client.v4'

function mergeSettings(base: AppSettings, incoming?: Partial<AppSettings>): AppSettings {
  return {
    workspace: { ...base.workspace, ...(incoming?.workspace ?? {}) },
    profile: { ...base.profile, ...(incoming?.profile ?? {}) },
    notifications: { ...base.notifications, ...(incoming?.notifications ?? {}) },
  }
}

function loadState(): AppState {
  const seed = createSeedState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (
      !parsed ||
      parsed.version !== APP_VERSION ||
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.customers) ||
      !Array.isArray(parsed.orders) ||
      !Array.isArray(parsed.campaigns) ||
      !Array.isArray(parsed.integrations) ||
      !Array.isArray(parsed.tickets) ||
      !Array.isArray(parsed.activity) ||
      parsed.clients.length === 0
    ) {
      return seed
    }
    return {
      version: APP_VERSION,
      clients: parsed.clients,
      customers: parsed.customers,
      orders: parsed.orders,
      campaigns: parsed.campaigns,
      integrations: parsed.integrations,
      tickets: parsed.tickets,
      activity: parsed.activity,
      settings: mergeSettings(seed.settings, parsed.settings),
    }
  } catch {
    return seed
  }
}

function loadClientId() {
  try {
    return localStorage.getItem(CLIENT_KEY) ?? 'all'
  } catch {
    return 'all'
  }
}

interface CreateClientInput {
  name: string
  brand: string
  industry: Industry
  contactName: string
  contactEmail: string
  contactPhone: string
  locations: string[]
  timezone: string
  tier: Client['tier']
  mrr: number
}

interface CreateCampaignInput {
  clientId: string
  name: string
  channel: Channel
  objective: CampaignObjective
  segment: Segment
  budget: number
  offer: string
  notes: string
  status: CampaignStatus
  scheduledAt?: string
}

interface CreateTicketInput {
  clientId: string
  subject: string
  description: string
  priority: TicketPriority
  assignee: string
  requester: string
}

interface StoreValue {
  state: AppState
  selectedClientId: string
  setSelectedClientId: (id: string) => void
  createClient: (input: CreateClientInput) => Client
  updateClient: (id: string, patch: Partial<Client>) => void
  setClientStatus: (id: string, status: ClientStatus) => void
  toggleTask: (clientId: string, stageId: string, taskId: string) => void
  createCampaign: (input: CreateCampaignInput) => Campaign
  updateCampaign: (id: string, patch: Partial<Campaign>) => void
  deleteCampaign: (id: string) => void
  launchCampaign: (id: string) => Promise<void>
  completeCampaign: (id: string) => void
  retryLog: (integrationId: string, logId: string) => Promise<void>
  simulateEvent: (integrationId: string) => Promise<void>
  simulateFailure: (integrationId: string) => Promise<void>
  createTicket: (input: CreateTicketInput) => Ticket
  updateTicket: (id: string, patch: Partial<Ticket>, historyLabel?: string) => void
  addTicketNote: (id: string, body: string, internal: boolean) => void
  saveSettings: (settings: AppSettings) => void
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [selectedClientId, setSelectedClientIdState] = useState<string>(() => loadClientId())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be unavailable or full; the demo keeps working in memory.
    }
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem(CLIENT_KEY, selectedClientId)
    } catch {
      // Ignore storage failures.
    }
  }, [selectedClientId])

  useEffect(() => {
    if (selectedClientId !== 'all' && !state.clients.some((client) => client.id === selectedClientId)) {
      setSelectedClientIdState('all')
    }
  }, [state.clients, selectedClientId])

  const actor = state.settings.profile.name

  const setSelectedClientId = useCallback((id: string) => setSelectedClientIdState(id), [])

  const pushActivity = useCallback(
    (current: AppState, entry: Omit<ActivityEntry, 'id' | 'at'>): ActivityEntry[] =>
      [{ ...entry, id: uid('act'), at: new Date().toISOString() }, ...current.activity].slice(0, 120),
    [],
  )

  const createClient = useCallback(
    (input: CreateClientInput) => {
      const client: Client = {
        ...input,
        id: uid('cli'),
        status: 'Onboarding',
        createdAt: new Date().toISOString(),
        initials: initialsOf(input.brand || input.name),
        brandColor: '#2563eb',
        onboarding: createOnboardingStages(),
      }
      setState((current) => ({
        ...current,
        clients: [client, ...current.clients],
        activity: pushActivity(current, {
          clientId: client.id,
          type: 'client',
          title: `${client.name} added to the workspace`,
          description: 'Implementation workspace created. Onboarding checklist is ready for kickoff.',
          actor,
        }),
      }))
      return client
    },
    [actor, pushActivity],
  )

  const updateClient = useCallback(
    (id: string, patch: Partial<Client>) => {
      setState((current) => {
        const target = current.clients.find((client) => client.id === id)
        if (!target) return current
        return {
          ...current,
          clients: current.clients.map((client) => (client.id === id ? { ...client, ...patch } : client)),
          activity: pushActivity(current, {
            clientId: id,
            type: 'client',
            title: `${target.name} profile updated`,
            description: 'Client profile details were changed by the implementation team.',
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const setClientStatus = useCallback(
    (id: string, status: ClientStatus) => {
      setState((current) => {
        const target = current.clients.find((client) => client.id === id)
        if (!target) return current
        return {
          ...current,
          clients: current.clients.map((client) => (client.id === id ? { ...client, status } : client)),
          activity: pushActivity(current, {
            clientId: id,
            type: 'client',
            title: `${target.name} marked ${status}`,
            description: `Workspace status changed from ${target.status} to ${status}.`,
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const toggleTask = useCallback(
    (clientId: string, stageId: string, taskId: string) => {
      setState((current) => {
        const target = current.clients.find((client) => client.id === clientId)
        if (!target) return current
        let completedStageTitle = ''
        const onboarding = target.onboarding.map((stage) => {
          if (stage.id !== stageId) return stage
          const tasks = stage.tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task))
          const allDone = tasks.every((task) => task.done)
          if (allDone) completedStageTitle = stage.title
          return { ...stage, tasks, completedAt: allDone ? new Date().toISOString() : undefined }
        })
        const allComplete = onboarding.every((stage) => stage.tasks.every((task) => task.done))
        const status: ClientStatus =
          target.status === 'Paused' ? 'Paused' : allComplete ? 'Live' : 'Onboarding'
        const activity = pushActivity(current, {
          clientId,
          type: 'onboarding',
          title: completedStageTitle
            ? `${completedStageTitle} completed`
            : `Checklist updated for ${target.name}`,
          description: completedStageTitle
            ? allComplete
              ? 'All onboarding stages are complete. The client workspace is now live.'
              : 'Stage checklist completed. The next implementation stage is ready.'
            : 'An onboarding task was updated.',
          actor,
        })
        return {
          ...current,
          clients: current.clients.map((client) =>
            client.id === clientId ? { ...client, onboarding, status } : client,
          ),
          activity,
        }
      })
    },
    [actor, pushActivity],
  )

  const createCampaign = useCallback(
    (input: CreateCampaignInput) => {
      const campaign: Campaign = {
        ...input,
        id: uid('cmp'),
        createdAt: new Date().toISOString(),
        audienceSize: state.customers.filter(
          (customer) =>
            customer.clientId === input.clientId &&
            getCustomerStats(customer, state.orders).segment === input.segment,
        ).length,
        metrics: { reach: 0, opens: 0, clicks: 0, conversions: 0, revenue: 0 },
      }
      setState((current) => {
        const client = current.clients.find((item) => item.id === input.clientId)
        return {
          ...current,
          campaigns: [campaign, ...current.campaigns],
          activity: pushActivity(current, {
            clientId: input.clientId,
            type: 'campaign',
            title: `${campaign.name} created`,
            description: `${input.channel} campaign saved as ${input.status} for the ${input.segment} segment${client ? ` at ${client.name}` : ''}.`,
            actor,
          }),
        }
      })
      return campaign
    },
    [actor, pushActivity, state.customers, state.orders],
  )

  const updateCampaign = useCallback(
    (id: string, patch: Partial<Campaign>) => {
      setState((current) => {
        const target = current.campaigns.find((campaign) => campaign.id === id)
        if (!target) return current
        return {
          ...current,
          campaigns: current.campaigns.map((campaign) =>
            campaign.id === id ? { ...campaign, ...patch } : campaign,
          ),
          activity: pushActivity(current, {
            clientId: target.clientId,
            type: 'campaign',
            title: `${patch.name ?? target.name} updated`,
            description: 'Campaign configuration was updated by the implementation team.',
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const deleteCampaign = useCallback(
    (id: string) => {
      setState((current) => {
        const target = current.campaigns.find((campaign) => campaign.id === id)
        if (!target) return current
        return {
          ...current,
          campaigns: current.campaigns.filter((campaign) => campaign.id !== id),
          activity: pushActivity(current, {
            clientId: target.clientId,
            type: 'campaign',
            title: `${target.name} deleted`,
            description: 'Campaign removed from the workspace.',
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const launchCampaign = useCallback(
    async (id: string) => {
      await sleep(700)
      setState((current) => {
        const target = current.campaigns.find((campaign) => campaign.id === id)
        if (!target) return current
        const clientOrders = current.orders.filter((order) => order.clientId === target.clientId)
        const aov = clientOrders.length
          ? clientOrders.reduce((sum, order) => sum + order.amount, 0) / clientOrders.length
          : 2000
        const audience = current.customers.filter(
          (customer) =>
            customer.clientId === target.clientId &&
            getCustomerStats(customer, current.orders).segment === target.segment,
        ).length
        const rates =
          target.channel === 'WhatsApp'
            ? { open: 0.74, click: 0.19, conversion: 0.28 }
            : target.channel === 'Email'
              ? { open: 0.46, click: 0.13, conversion: 0.22 }
              : { open: 0.88, click: 0.06, conversion: 0.18 }
        const reach = Math.round(audience * (0.86 + Math.random() * 0.1))
        const opens = Math.round(reach * rates.open * (0.92 + Math.random() * 0.14))
        const clicks = Math.round(opens * rates.click * (0.85 + Math.random() * 0.25))
        const conversions = clicks > 1 ? Math.max(1, Math.round(clicks * rates.conversion)) : 0
        const revenue = Math.round((conversions * aov * 2.1) / 10) * 10
        return {
          ...current,
          campaigns: current.campaigns.map((campaign) =>
            campaign.id === id
              ? {
                  ...campaign,
                  status: 'Active' as const,
                  launchedAt: new Date().toISOString(),
                  audienceSize: audience,
                  metrics: { reach, opens, clicks, conversions, revenue },
                }
              : campaign,
          ),
          activity: pushActivity(current, {
            clientId: target.clientId,
            type: 'campaign',
            title: `${target.name} is live`,
            description: `Simulated ${target.channel} delivery to ${audience} ${target.segment} customers. Metrics are demo estimates.`,
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const completeCampaign = useCallback(
    (id: string) => {
      setState((current) => {
        const target = current.campaigns.find((campaign) => campaign.id === id)
        if (!target) return current
        const scale = 1.65
        return {
          ...current,
          campaigns: current.campaigns.map((campaign) =>
            campaign.id === id
              ? {
                  ...campaign,
                  status: 'Completed' as const,
                  completedAt: new Date().toISOString(),
                  metrics: {
                    reach: Math.min(campaign.audienceSize, Math.round(campaign.metrics.reach * scale)),
                    opens: Math.min(campaign.audienceSize, Math.round(campaign.metrics.opens * scale)),
                    clicks: Math.round(campaign.metrics.clicks * scale),
                    conversions: Math.round(campaign.metrics.conversions * scale),
                    revenue: Math.round(campaign.metrics.revenue * scale),
                  },
                }
              : campaign,
          ),
          activity: pushActivity(current, {
            clientId: target.clientId,
            type: 'campaign',
            title: `${target.name} completed`,
            description: 'Campaign delivery finished and final demo metrics were recorded.',
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const recomputeStatus = (integration: Integration): Integration => {
    const recent = integration.logs.slice(0, 6)
    const unresolved = recent.filter((log) => !log.resolved && log.statusCode >= 400)
    const status = unresolved.some((log) => log.statusCode >= 500 || log.statusCode === 401)
      ? 'failed'
      : unresolved.length > 0
        ? 'warning'
        : 'connected'
    return { ...integration, status }
  }

  const retryLog = useCallback(
    async (integrationId: string, logId: string) => {
      await sleep(650)
      setState((current) => {
        const integration = current.integrations.find((item) => item.id === integrationId)
        const log = integration?.logs.find((item) => item.id === logId)
        if (!integration || !log) return current
        const updatedLog: IntegrationLog = {
          ...log,
          statusCode: 200,
          latencyMs: Math.round(120 + Math.random() * 280),
          resolved: true,
          attempts: log.attempts + 1,
          at: new Date().toISOString(),
          errorCode: undefined,
          errorMessage: undefined,
          responseBody: JSON.stringify(
            {
              ok: true,
              event: log.event,
              received_at: new Date().toISOString(),
              processed: Math.max(1, Math.round(Math.random() * 8)),
              retried: true,
              request_id: `req_${Math.floor(Math.random() * 9000000 + 1000000)}`,
            },
            null,
            2,
          ),
        }
        const updated: Integration = recomputeStatus({
          ...integration,
          logs: [updatedLog, ...integration.logs.filter((item) => item.id !== logId)],
          lastSyncAt: new Date().toISOString(),
          uptime: Math.min(99.99, integration.uptime + 0.05),
        })
        return {
          ...current,
          integrations: current.integrations.map((item) => (item.id === integrationId ? updated : item)),
          activity: pushActivity(current, {
            clientId: integration.clientId,
            type: 'integration',
            title: `Retried ${integration.name} event`,
            description: `Event ${log.event} retried successfully. Connector is now ${updated.status}.`,
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const simulateEvent = useCallback(
    async (integrationId: string) => {
      await sleep(500)
      setState((current) => {
        const integration = current.integrations.find((item) => item.id === integrationId)
        if (!integration) return current
        const event =
          integration.type === 'Webhook'
            ? 'loyalty.tier.changed'
            : integration.type === 'POS'
              ? 'pos.transaction.sync'
              : integration.type === 'Customer Database'
                ? 'warehouse.delta'
                : 'customer.sync'
        const log: IntegrationLog = {
          id: uid('log'),
          at: new Date().toISOString(),
          method: integration.type === 'Customer Database' ? 'GET' : 'POST',
          path: integration.endpoints[0]?.path ?? '/events',
          statusCode: integration.type === 'Webhook' ? 202 : 200,
          latencyMs: Math.round(90 + Math.random() * 320),
          event,
          requestBody: JSON.stringify(
            {
              event,
              event_id: `evt_${Math.floor(Math.random() * 900000 + 100000)}`,
              source: 'demo-simulator',
              data: { client_id: integration.clientId },
            },
            null,
            2,
          ),
          responseBody: JSON.stringify(
            { ok: true, event, processed: 1, request_id: `req_${Math.floor(Math.random() * 9000000)}` },
            null,
            2,
          ),
          retryable: false,
          attempts: 1,
          resolved: true,
        }
        const updated = { ...integration, logs: [log, ...integration.logs], lastSyncAt: log.at }
        return {
          ...current,
          integrations: current.integrations.map((item) => (item.id === integrationId ? updated : item)),
          activity: pushActivity(current, {
            clientId: integration.clientId,
            type: 'integration',
            title: `Simulated ${event}`,
            description: `${integration.name} accepted a demo event. No external system was contacted.`,
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const simulateFailure = useCallback(
    async (integrationId: string) => {
      await sleep(500)
      setState((current) => {
        const integration = current.integrations.find((item) => item.id === integrationId)
        if (!integration) return current
        const isServer = Math.random() > 0.4
        const statusCode = isServer ? 500 : 429
        const log: IntegrationLog = {
          id: uid('log'),
          at: new Date().toISOString(),
          method: 'POST',
          path: integration.endpoints[0]?.path ?? '/events',
          statusCode,
          latencyMs: Math.round(500 + Math.random() * 1400),
          event: integration.type === 'POS' ? 'pos.transaction.sync' : 'order.completed',
          requestBody: JSON.stringify(
            { event: 'order.completed', source: 'demo-failure-simulator', client_id: integration.clientId },
            null,
            2,
          ),
          responseBody: JSON.stringify(
            {
              ok: false,
              error: {
                code: isServer ? 'UPSTREAM_UNAVAILABLE' : 'RATE_LIMITED',
                message: isServer
                  ? 'Upstream gateway returned 500 after 2 attempts.'
                  : 'Rate limit exceeded — retry after 30 seconds.',
              },
            },
            null,
            2,
          ),
          errorCode: isServer ? 'UPSTREAM_UNAVAILABLE' : 'RATE_LIMITED',
          errorMessage: isServer
            ? 'Upstream gateway returned 500 after 2 attempts.'
            : 'Rate limit exceeded — retry after 30 seconds.',
          retryable: true,
          attempts: 2,
          resolved: false,
        }
        const updated: Integration = {
          ...integration,
          status: isServer ? 'failed' : 'warning',
          logs: [log, ...integration.logs],
        }
        return {
          ...current,
          integrations: current.integrations.map((item) => (item.id === integrationId ? updated : item)),
          activity: pushActivity(current, {
            clientId: integration.clientId,
            type: 'integration',
            title: `Failure simulated on ${integration.name}`,
            description: `Injected HTTP ${statusCode} demo error. Open the log to review the troubleshooting guidance and retry.`,
            actor,
          }),
        }
      })
    },
    [actor, pushActivity],
  )

  const createTicket = useCallback(
    (input: CreateTicketInput) => {
      const existing = state.tickets
        .map((ticket) => Number(ticket.id.replace(/\D/g, '')))
        .filter((value) => Number.isFinite(value))
      const nextId = Math.max(1040, ...existing) + 1
      const now = new Date().toISOString()
      const ticket: Ticket = {
        ...input,
        id: `tkt_${nextId}`,
        status: 'Open',
        createdAt: now,
        updatedAt: now,
        tags: ['new'],
        notes: [],
        history: [{ id: uid('evt'), at: now, label: 'Ticket created', actor }],
      }
      setState((current) => ({
        ...current,
        tickets: [ticket, ...current.tickets],
        activity: pushActivity(current, {
          clientId: input.clientId,
          type: 'support',
          title: `Ticket opened: ${input.subject}`,
          description: `${input.priority} priority support request created for ${input.requester}.`,
          actor,
        }),
      }))
      return ticket
    },
    [actor, pushActivity, state.tickets],
  )

  const updateTicket = useCallback(
    (id: string, patch: Partial<Ticket>, historyLabel?: string) => {
      setState((current) => {
        const target = current.tickets.find((ticket) => ticket.id === id)
        if (!target) return current
        const now = new Date().toISOString()
        const resolvedAt =
          patch.status === 'Resolved' ? (target.resolvedAt ?? now) : patch.status ? undefined : target.resolvedAt
        return {
          ...current,
          tickets: current.tickets.map((ticket) =>
            ticket.id === id
              ? {
                  ...ticket,
                  ...patch,
                  resolvedAt,
                  updatedAt: now,
                  history: historyLabel
                    ? [...ticket.history, { id: uid('evt'), at: now, label: historyLabel, actor }]
                    : ticket.history,
                }
              : ticket,
          ),
          activity: historyLabel
            ? pushActivity(current, {
                clientId: target.clientId,
                type: 'support',
                title: `${target.subject} updated`,
                description: historyLabel,
                actor,
              })
            : current.activity,
        }
      })
    },
    [actor, pushActivity],
  )

  const addTicketNote = useCallback(
    (id: string, body: string, internal: boolean) => {
      setState((current) => {
        const target = current.tickets.find((ticket) => ticket.id === id)
        if (!target) return current
        const now = new Date().toISOString()
        return {
          ...current,
          tickets: current.tickets.map((ticket) =>
            ticket.id === id
              ? {
                  ...ticket,
                  updatedAt: now,
                  notes: [
                    ...ticket.notes,
                    { id: uid('note'), author: actor, body, at: now, internal },
                  ],
                  history: [
                    ...ticket.history,
                    { id: uid('evt'), at: now, label: internal ? 'Internal note added' : 'Customer reply added', actor },
                  ],
                }
              : ticket,
          ),
        }
      })
    },
    [actor],
  )

  const saveSettings = useCallback(
    (settings: AppSettings) => {
      setState((current) => ({
        ...current,
        settings,
        activity: pushActivity(current, {
          clientId: 'all',
          type: 'settings',
          title: 'Workspace settings updated',
          description: 'Profile, notification or workspace preferences were saved.',
          actor: settings.profile.name,
        }),
      }))
    },
    [pushActivity],
  )

  const resetDemo = useCallback(() => {
    const fresh = createSeedState()
    setState(fresh)
    setSelectedClientIdState('all')
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
      localStorage.setItem(CLIENT_KEY, 'all')
    } catch {
      // Ignore.
    }
  }, [])

  const value = useMemo<StoreValue>(
    () => ({
      state,
      selectedClientId,
      setSelectedClientId,
      createClient,
      updateClient,
      setClientStatus,
      toggleTask,
      createCampaign,
      updateCampaign,
      deleteCampaign,
      launchCampaign,
      completeCampaign,
      retryLog,
      simulateEvent,
      simulateFailure,
      createTicket,
      updateTicket,
      addTicketNote,
      saveSettings,
      resetDemo,
    }),
    [
      state,
      selectedClientId,
      setSelectedClientId,
      createClient,
      updateClient,
      setClientStatus,
      toggleTask,
      createCampaign,
      updateCampaign,
      deleteCampaign,
      launchCampaign,
      completeCampaign,
      retryLog,
      simulateEvent,
      simulateFailure,
      createTicket,
      updateTicket,
      addTicketNote,
      saveSettings,
      resetDemo,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
