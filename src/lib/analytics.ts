import type {
  AppState,
  Campaign,
  Client,
  Customer,
  DateRange,
  Insight,
  Order,
  Segment,
} from './types'
import { getCustomerStats, SEGMENTS } from './segments'
import {
  addDays,
  currentRange,
  dateRangeDays,
  formatCompactCurrency,
  formatCompactNumber,
  inRange,
  percentChange,
  previousRange,
  startOfDay,
} from './utils'

export function clientsFor(state: AppState, clientId: string) {
  return clientId === 'all' ? state.clients : state.clients.filter((client) => client.id === clientId)
}

export function scopedOrders(state: AppState, clientId: string) {
  return clientId === 'all' ? state.orders : state.orders.filter((order) => order.clientId === clientId)
}

export function scopedCustomers(state: AppState, clientId: string) {
  return clientId === 'all' ? state.customers : state.customers.filter((customer) => customer.clientId === clientId)
}

export function clientProgress(client: Client) {
  const tasks = client.onboarding.flatMap((stage) => stage.tasks)
  const done = tasks.filter((task) => task.done).length
  return {
    done,
    total: tasks.length,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    stagesComplete: client.onboarding.filter((stage) => stage.tasks.every((task) => task.done)).length,
  }
}

export interface Bucket {
  key: string
  label: string
  start: Date
  end: Date
}

export function buildBuckets(range: DateRange, now = new Date()): Bucket[] {
  const days = dateRangeDays(range)
  if (range === '12m' || range === 'all') {
    return Array.from({ length: 12 }, (_, index) => {
      const start = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
      const end = new Date(now.getFullYear(), now.getMonth() - 10 + index, 0, 23, 59, 59, 999)
      return {
        key: start.toISOString(),
        label: start.toLocaleDateString('en-IN', { month: 'short' }),
        start,
        end,
      }
    })
  }
  if (range === '90d') {
    return Array.from({ length: 13 }, (_, index) => {
      const end = addDays(now, -(12 - index) * 7)
      const start = startOfDay(addDays(end, -6))
      return {
        key: start.toISOString(),
        label: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        start,
        end,
      }
    })
  }
  return Array.from({ length: days }, (_, index) => {
    const start = startOfDay(addDays(now, -days + 1 + index))
    const end = new Date(start)
    end.setHours(23, 59, 59, 999)
    return {
      key: start.toISOString(),
      label: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      start,
      end,
    }
  })
}

function periodTotals(orders: Order[], start: Date, end: Date) {
  const inPeriod = orders.filter((order) => inRange(order.date, start, end))
  const revenue = inPeriod.reduce((sum, order) => sum + order.amount, 0)
  const orderCount = inPeriod.length
  const customers = new Set(inPeriod.map((order) => order.customerId))
  const counts = new Map<string, number>()
  inPeriod.forEach((order) => counts.set(order.customerId, (counts.get(order.customerId) ?? 0) + 1))
  const repeatCustomers = Array.from(counts.values()).filter((count) => count >= 2).length
  return {
    revenue,
    orderCount,
    activeCustomers: customers.size,
    repeatRate: customers.size ? (repeatCustomers / customers.size) * 100 : 0,
    aov: orderCount ? revenue / orderCount : 0,
  }
}

export function getOverview(state: AppState, clientId: string, range: DateRange) {
  const now = new Date()
  const orders = scopedOrders(state, clientId)
  const customers = scopedCustomers(state, clientId)
  const current = currentRange(range, now)
  const previous = previousRange(range, now)
  const totals = periodTotals(orders, current.start, current.end)
  const prevTotals = periodTotals(orders, previous.start, previous.end)
  const buckets = buildBuckets(range, now)

  const revenueSeries = buckets.map((bucket) => {
    const bucketOrders = orders.filter((order) => inRange(order.date, bucket.start, bucket.end))
    return {
      label: bucket.label,
      revenue: bucketOrders.reduce((sum, order) => sum + order.amount, 0),
      orders: bucketOrders.length,
    }
  })

  const retentionSeries = buildBuckets('12m', now).map((bucket) => {
    const bucketOrders = orders.filter((order) => inRange(order.date, bucket.start, bucket.end))
    const ids = Array.from(new Set(bucketOrders.map((order) => order.customerId)))
    const newIds = new Set<string>()
    ids.forEach((id) => {
      const customer = customers.find((item) => item.id === id)
      if (customer && inRange(customer.joinedAt, bucket.start, bucket.end)) newIds.add(id)
    })
    const returning = ids.length - newIds.size
    return {
      label: bucket.label,
      new: newIds.size,
      returning,
      retention: ids.length ? Math.round((returning / ids.length) * 100) : 0,
    }
  })

  const segmentStats = SEGMENTS.map((segment) => {
    const members = customers.filter((customer) => getCustomerStats(customer, orders, now).segment === segment)
    const ltv = members.reduce((sum, customer) => sum + getCustomerStats(customer, orders, now).lifetimeValue, 0)
    return { segment, count: members.length, ltv }
  })

  const campaigns = state.campaigns.filter(
    (campaign) => clientId === 'all' || campaign.clientId === clientId,
  )
  const sentCampaigns = campaigns.filter((campaign) => campaign.status === 'Active' || campaign.status === 'Completed')
  const campaignRevenue = sentCampaigns.reduce((sum, campaign) => sum + campaign.metrics.revenue, 0)
  const campaignBudget = sentCampaigns.reduce((sum, campaign) => sum + campaign.budget, 0)
  const campaignConversions = sentCampaigns.reduce((sum, campaign) => sum + campaign.metrics.conversions, 0)
  const campaignReach = sentCampaigns.reduce((sum, campaign) => sum + campaign.metrics.reach, 0)

  const orderChannels = (['Online', 'In-store', 'App'] as const).map((channel) => ({
    name: channel,
    value: orders.filter((order) => order.channel === channel).reduce((sum, order) => sum + order.amount, 0),
  }))

  const integrations = state.integrations.filter(
    (integration) => clientId === 'all' || integration.clientId === clientId,
  )
  const clients = clientsFor(state, clientId)

  return {
    totals,
    deltas: {
      revenue: percentChange(totals.revenue, prevTotals.revenue),
      activeCustomers: percentChange(totals.activeCustomers, prevTotals.activeCustomers),
      repeatRate: totals.repeatRate - prevTotals.repeatRate,
      aov: percentChange(totals.aov, prevTotals.aov),
    },
    previousTotals: prevTotals,
    revenueSeries,
    retentionSeries,
    segmentStats,
    campaigns,
    campaignSummary: {
      sent: sentCampaigns.length,
      active: campaigns.filter((campaign) => campaign.status === 'Active').length,
      revenue: campaignRevenue,
      budget: campaignBudget,
      roi: campaignBudget ? ((campaignRevenue - campaignBudget) / campaignBudget) * 100 : 0,
      conversions: campaignConversions,
      reach: campaignReach,
    },
    orderChannels,
    integrations,
    clients,
    insights: buildInsights({
      state,
      clientId,
      totals,
      prevTotals,
      segmentStats,
      campaigns,
      integrations,
      clients,
      now,
    }),
    activity: state.activity.filter((entry) => clientId === 'all' || entry.clientId === clientId),
  }
}

function buildInsights(input: {
  state: AppState
  clientId: string
  totals: ReturnType<typeof periodTotals>
  prevTotals: ReturnType<typeof periodTotals>
  segmentStats: Array<{ segment: Segment; count: number; ltv: number }>
  campaigns: Campaign[]
  integrations: AppState['integrations']
  clients: Client[]
  now: Date
}): Insight[] {
  const insights: Insight[] = []
  const atRisk = input.segmentStats.find((item) => item.segment === 'At Risk')
  const dormant = input.segmentStats.find((item) => item.segment === 'Dormant')
  const lapsedValue = (atRisk?.ltv ?? 0) + (dormant?.ltv ?? 0)
  if ((atRisk?.count ?? 0) + (dormant?.count ?? 0) > 0) {
    insights.push({
      id: 'lapsed',
      tone: 'warning',
      title: `${formatCompactNumber((atRisk?.count ?? 0) + (dormant?.count ?? 0))} customers are lapsed`,
      description: `${formatCompactCurrency(lapsedValue)} in lifetime value sits in At Risk and Dormant. A win-back wave could protect repeat revenue.`,
      metric: `${formatCompactCurrency(lapsedValue)} at risk`,
      actionLabel: 'View customers',
      actionTo: '/customers?segment=At%20Risk',
    })
  }
  const failed = input.integrations.filter((integration) => integration.status === 'failed')
  const warning = input.integrations.filter((integration) => integration.status === 'warning')
  if (failed.length > 0) {
    insights.push({
      id: 'integrations-failed',
      tone: 'critical',
      title: `${failed.length} integration${failed.length > 1 ? 's' : ''} need attention`,
      description: `${failed.map((integration) => integration.name).join(', ')} ${failed.length > 1 ? 'are' : 'is'} failing. Retry failed events or inspect the error payloads before the next sync window.`,
      actionLabel: 'Open monitoring',
      actionTo: '/integrations',
    })
  } else if (warning.length > 0) {
    insights.push({
      id: 'integrations-warning',
      tone: 'warning',
      title: 'Integration warnings detected',
      description: `${warning.length} connector${warning.length > 1 ? 's have' : ' has'} unresolved warnings. Review response codes and retry windows to avoid data gaps.`,
      actionLabel: 'Inspect logs',
      actionTo: '/integrations',
    })
  }
  const repeatDelta = input.totals.repeatRate - input.prevTotals.repeatRate
  if (input.totals.repeatRate < 35) {
    insights.push({
      id: 'repeat-low',
      tone: 'info',
      title: `Repeat purchase rate is ${input.totals.repeatRate.toFixed(1)}%`,
      description: `That is ${repeatDelta >= 0 ? 'up' : 'down'} ${Math.abs(repeatDelta).toFixed(1)} pts versus the previous period. Target the 2nd purchase within 45 days to lift retention.`,
      actionLabel: 'See segments',
      actionTo: '/customers',
    })
  } else {
    insights.push({
      id: 'repeat-healthy',
      tone: 'positive',
      title: `Repeat rate is holding at ${input.totals.repeatRate.toFixed(1)}%`,
      description: `Returning customers drove ${formatCompactCurrency(input.totals.revenue)} in revenue this period. Keep VIP and Loyal cadence campaigns running.`,
      metric: `${repeatDelta >= 0 ? '+' : ''}${repeatDelta.toFixed(1)} pts`,
    })
  }
  const completed = input.campaigns
    .filter((campaign) => campaign.status === 'Completed' && campaign.budget > 0)
    .map((campaign) => ({
      campaign,
      roi: ((campaign.metrics.revenue - campaign.budget) / campaign.budget) * 100,
    }))
    .sort((a, b) => b.roi - a.roi)
  if (completed[0]) {
    insights.push({
      id: 'best-campaign',
      tone: 'positive',
      title: `“${completed[0].campaign.name}” is the top performer`,
      description: `${completed[0].roi.toFixed(0)}% ROI with ${formatCompactCurrency(completed[0].campaign.metrics.revenue)} attributed revenue. Reuse this offer and channel mix for the next wave.`,
      metric: `${completed[0].roi.toFixed(0)}% ROI`,
      actionLabel: 'View campaign',
      actionTo: `/campaigns/${completed[0].campaign.id}`,
    })
  }
  const stalled = input.clients.filter(
    (client) =>
      client.status === 'Onboarding' &&
      client.onboarding.some(
        (stage) =>
          !stage.tasks.every((task) => task.done) &&
          stage.tasks.some((task) => task.done) &&
          stage.tasks.filter((task) => !task.done).length >= 2,
      ),
  )
  if (stalled.length > 0) {
    insights.push({
      id: 'onboarding-stalled',
      tone: 'info',
      title: `${stalled[0].name} has an onboarding blocker`,
      description: `${clientProgress(stalled[0]).percent}% complete. Review the open checklist items with the client to protect the go-live date.`,
      actionLabel: 'Open onboarding',
      actionTo: `/clients/${stalled[0].id}`,
    })
  }
  const aovDelta = percentChange(input.totals.aov, input.prevTotals.aov)
  if (input.totals.aov > 0 && Math.abs(aovDelta) > 12) {
    insights.push({
      id: 'aov-change',
      tone: aovDelta > 0 ? 'positive' : 'warning',
      title: `Average order value ${aovDelta > 0 ? 'increased' : 'declined'} ${Math.abs(aovDelta).toFixed(1)}%`,
      description: `${formatCompactCurrency(input.totals.aov)} per order versus ${formatCompactCurrency(input.prevTotals.aov)} in the prior period. ${
        aovDelta > 0 ? 'Bundle and upsell campaigns are contributing.' : 'Review discount depth and product mix.'
      }`,
      metric: formatCompactCurrency(input.totals.aov),
    })
  }
  return insights.slice(0, 5)
}

export function campaignRoi(campaign: Campaign) {
  if (!campaign.budget) return 0
  return ((campaign.metrics.revenue - campaign.budget) / campaign.budget) * 100
}

export function campaignConversionRate(campaign: Campaign) {
  if (!campaign.metrics.reach) return 0
  return (campaign.metrics.conversions / campaign.metrics.reach) * 100
}

export function segmentCustomers(customers: Customer[], orders: Order[], segment: Segment, now = new Date()) {
  return customers
    .map((customer) => ({ customer, stats: getCustomerStats(customer, orders, now) }))
    .filter((entry) => entry.stats.segment === segment)
}

export function averageOrderValue(orders: Order[]) {
  return orders.length ? orders.reduce((sum, order) => sum + order.amount, 0) / orders.length : 0
}
