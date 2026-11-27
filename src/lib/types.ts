export type ClientStatus = 'Live' | 'Onboarding' | 'Paused'
export type Industry =
  | 'Fashion Retail'
  | 'Food & Beverage'
  | 'Sports Retail'
  | 'Beauty & Wellness'
  | 'Home & Living'

export type Channel = 'WhatsApp' | 'Email' | 'SMS'
export type Segment = 'VIP' | 'Loyal' | 'New' | 'At Risk' | 'Dormant'
export type CampaignStatus = 'Draft' | 'Scheduled' | 'Active' | 'Completed'
export type CampaignObjective = 'Retention' | 'Win-back' | 'Acquisition' | 'Upsell' | 'Loyalty'
export type OrderChannel = 'In-store' | 'Online' | 'App'
export type IntegrationType = 'REST API' | 'Webhook' | 'POS' | 'Customer Database'
export type IntegrationStatus = 'connected' | 'warning' | 'failed'
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved'
export type StageId = 'account' | 'data' | 'segments' | 'campaigns' | 'golive'
export type DateRange = '7d' | '30d' | '90d' | '12m' | 'all'

export interface OnboardingTask {
  id: string
  label: string
  done: boolean
}

export interface OnboardingStage {
  id: StageId
  title: string
  description: string
  tasks: OnboardingTask[]
  completedAt?: string
}

export interface ActivityEntry {
  id: string
  at: string
  clientId: string
  type: 'client' | 'onboarding' | 'campaign' | 'integration' | 'support' | 'customer' | 'settings'
  title: string
  description: string
  actor: string
}

export interface Client {
  id: string
  name: string
  brand: string
  industry: Industry
  contactName: string
  contactEmail: string
  contactPhone: string
  locations: string[]
  timezone: string
  tier: 'Enterprise' | 'Growth' | 'Starter'
  status: ClientStatus
  createdAt: string
  mrr: number
  initials: string
  brandColor: string
  onboarding: OnboardingStage[]
}

export interface Customer {
  id: string
  clientId: string
  name: string
  email: string
  phone: string
  city: string
  joinedAt: string
  channel: Channel
  tags: string[]
}

export interface Order {
  id: string
  clientId: string
  customerId: string
  date: string
  amount: number
  channel: OrderChannel
  items: number
  category: string
}

export interface CampaignMetrics {
  reach: number
  opens: number
  clicks: number
  conversions: number
  revenue: number
}

export interface Campaign {
  id: string
  clientId: string
  name: string
  channel: Channel
  objective: CampaignObjective
  segment: Segment
  status: CampaignStatus
  budget: number
  offer: string
  notes: string
  createdAt: string
  scheduledAt?: string
  launchedAt?: string
  completedAt?: string
  audienceSize: number
  metrics: CampaignMetrics
}

export interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  path: string
  description: string
}

export interface IntegrationLog {
  id: string
  at: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  path: string
  statusCode: number
  latencyMs: number
  event: string
  requestBody?: string
  responseBody: string
  errorCode?: string
  errorMessage?: string
  retryable: boolean
  attempts: number
  resolved: boolean
}

export interface Integration {
  id: string
  clientId: string
  name: string
  type: IntegrationType
  status: IntegrationStatus
  endpoint: string
  authType: string
  lastSyncAt: string
  uptime: number
  latencyMs: number
  description: string
  endpoints: ApiEndpoint[]
  logs: IntegrationLog[]
}

export interface TicketNote {
  id: string
  author: string
  body: string
  at: string
  internal: boolean
}

export interface TicketEvent {
  id: string
  at: string
  label: string
  actor: string
}

export interface Ticket {
  id: string
  clientId: string
  subject: string
  description: string
  priority: TicketPriority
  status: TicketStatus
  assignee: string
  requester: string
  tags: string[]
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  notes: TicketNote[]
  history: TicketEvent[]
}

export interface KbSection {
  heading: string
  body: string
}

export interface KbArticle {
  id: string
  title: string
  category: 'API & Webhooks' | 'Onboarding' | 'Data & Segments' | 'Campaigns'
  excerpt: string
  readMinutes: number
  updatedAt: string
  tags: string[]
  sections: KbSection[]
}

export interface WorkspaceSettings {
  workspaceName: string
  timezone: string
  dateFormat: 'DD MMM YYYY' | 'MMM DD, YYYY' | 'YYYY-MM-DD'
  weekStart: 'Monday' | 'Sunday'
  defaultLanding: 'overview' | 'clients' | 'customers' | 'campaigns'
  compactTables: boolean
}

export interface ProfileSettings {
  name: string
  email: string
  role: string
  avatarInitials: string
}

export interface NotificationSettings {
  campaignUpdates: boolean
  integrationAlerts: boolean
  supportTickets: boolean
  weeklyDigest: boolean
  productUpdates: boolean
}

export interface AppSettings {
  workspace: WorkspaceSettings
  profile: ProfileSettings
  notifications: NotificationSettings
}

export interface AppState {
  version: number
  clients: Client[]
  customers: Customer[]
  orders: Order[]
  campaigns: Campaign[]
  integrations: Integration[]
  tickets: Ticket[]
  activity: ActivityEntry[]
  settings: AppSettings
}

export interface CustomerStats {
  orderCount: number
  lifetimeValue: number
  averageOrderValue: number
  lastPurchaseAt: string | null
  daysSinceLastPurchase: number | null
  segment: Segment
}

export interface Insight {
  id: string
  tone: 'positive' | 'warning' | 'critical' | 'info'
  title: string
  description: string
  metric?: string
  actionLabel?: string
  actionTo?: string
}
