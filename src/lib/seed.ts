import type {
  ActivityEntry,
  AppState,
  Campaign,
  CampaignMetrics,
  CampaignStatus,
  Client,
  ClientStatus,
  Customer,
  Industry,
  Integration,
  IntegrationLog,
  IntegrationStatus,
  IntegrationType,
  KbArticle,
  OnboardingStage,
  Order,
  OrderChannel,
  Segment,
  Ticket,
} from './types'
import { getCustomerStats } from './segments'
import {
  addDays,
  hashString,
  mulberry32,
  pick,
  uid,
} from './utils'

export const APP_VERSION = 4

const FIRST_NAMES = [
  'Aarav', 'Vihaan', 'Aditi', 'Ananya', 'Rohan', 'Isha', 'Kabir', 'Meera', 'Arjun', 'Sara',
  'Dev', 'Naina', 'Kunal', 'Riya', 'Aditya', 'Pooja', 'Rahul', 'Sneha', 'Karan', 'Divya',
  'Nikhil', 'Tanya', 'Siddharth', 'Kavya', 'Manav', 'Neha', 'Varun', 'Priyanka', 'Aryan', 'Shruti',
  'Harsh', 'Aisha', 'Yash', 'Diya', 'Omkar', 'Lakshmi', 'Farhan', 'Zara', 'Vivek', 'Nandini',
  'Pranav', 'Ishita', 'Raghav', 'Myra', 'Sameer', 'Anjali', 'Tarun', 'Bhavna', 'Karthik', 'Simran',
  'Aniket', 'Trisha', 'Vikram', 'Sanya', 'Abhinav', 'Meghna', 'Gaurav', 'Ritika', 'Dhruv', 'Aparna',
]

const LAST_NAMES = [
  'Sharma', 'Mehta', 'Iyer', 'Kapoor', 'Rao', 'Malhotra', 'Nair', 'Banerjee', 'Shetty', 'Gupta',
  'Verma', 'Joshi', 'Reddy', 'Menon', 'Bhatia', 'Desai', 'Chatterjee', 'Pillai', 'Khanna', 'Agarwal',
  'Kulkarni', 'Sinha', 'Dutta', 'Patel', 'Shah', 'Grover', 'Sethi', 'Ranganathan', 'Bose', 'Chawla',
  'Jain', 'Sood', 'Kohli', 'Saxena', 'Ahuja', 'Mitra', 'Tyagi', 'Balan', 'Merchant', 'Dsouza',
]

type Persona = 'VIP' | 'Loyal' | 'New' | 'At Risk' | 'Dormant'

interface ClientSeed {
  id: string
  name: string
  brand: string
  industry: Industry
  contactName: string
  contactEmail: string
  contactPhone: string
  locations: string[]
  timezone: string
  tier: Client['tier']
  status: ClientStatus
  createdDaysAgo: number
  mrr: number
  initials: string
  brandColor: string
  slug: string
  domain: string
  cities: string[]
  categories: string[]
  baseAov: number
  customerCount: number
  completedStages: number
  partialTasks: number
  personaWeights: Record<Persona, number>
}

const CLIENT_SEEDS: ClientSeed[] = [
  {
    id: 'cli_northstar',
    name: 'Northstar Fashion',
    brand: 'Northstar',
    industry: 'Fashion Retail',
    contactName: 'Priya Nair',
    contactEmail: 'priya.nair@northstar.co',
    contactPhone: '+91 98200 44127',
    locations: ['Mumbai — Flagship', 'Bengaluru — Indiranagar', 'New Delhi — Khan Market'],
    timezone: 'Asia/Kolkata (IST)',
    tier: 'Enterprise',
    status: 'Live',
    createdDaysAgo: 428,
    mrr: 185000,
    initials: 'NF',
    brandColor: '#1d4ed8',
    slug: 'northstar',
    domain: 'northstar.co',
    cities: ['Mumbai', 'Bengaluru', 'New Delhi', 'Pune', 'Hyderabad'],
    categories: ['Womenswear', 'Menswear', 'Footwear', 'Accessories', 'Outerwear'],
    baseAov: 3450,
    customerCount: 420,
    completedStages: 5,
    partialTasks: 0,
    personaWeights: { VIP: 0.12, Loyal: 0.34, New: 0.2, 'At Risk': 0.16, Dormant: 0.18 },
  },
  {
    id: 'cli_urbanbite',
    name: 'UrbanBite',
    brand: 'UrbanBite',
    industry: 'Food & Beverage',
    contactName: 'Rahul Menon',
    contactEmail: 'rahul@urbanbite.in',
    contactPhone: '+91 99801 77320',
    locations: ['Bengaluru — Indiranagar', 'Bengaluru — Koramangala', 'Bengaluru — Whitefield', 'Mumbai — Bandra'],
    timezone: 'Asia/Kolkata (IST)',
    tier: 'Growth',
    status: 'Live',
    createdDaysAgo: 286,
    mrr: 95000,
    initials: 'UB',
    brandColor: '#c2410c',
    slug: 'urbanbite',
    domain: 'urbanbite.in',
    cities: ['Bengaluru', 'Mumbai', 'Chennai', 'Gurugram', 'Pune'],
    categories: ['Dining', 'Beverages', 'Desserts', 'Combos', 'Breakfast'],
    baseAov: 1450,
    customerCount: 320,
    completedStages: 5,
    partialTasks: 0,
    personaWeights: { VIP: 0.1, Loyal: 0.3, New: 0.24, 'At Risk': 0.18, Dormant: 0.18 },
  },
  {
    id: 'cli_pulse',
    name: 'Pulse Athletics',
    brand: 'Pulse',
    industry: 'Sports Retail',
    contactName: 'Ananya Deshpande',
    contactEmail: 'ananya@pulseathletics.in',
    contactPhone: '+91 97655 31008',
    locations: ['Pune — Baner', 'Hyderabad — Jubilee Hills'],
    timezone: 'Asia/Kolkata (IST)',
    tier: 'Starter',
    status: 'Onboarding',
    createdDaysAgo: 24,
    mrr: 35000,
    initials: 'PA',
    brandColor: '#0f766e',
    slug: 'pulse',
    domain: 'pulseathletics.in',
    cities: ['Pune', 'Hyderabad', 'Bengaluru', 'Mumbai'],
    categories: ['Running', 'Training', 'Outdoor', 'Accessories', 'Recovery'],
    baseAov: 2680,
    customerCount: 120,
    completedStages: 2,
    partialTasks: 2,
    personaWeights: { VIP: 0.1, Loyal: 0.26, New: 0.38, 'At Risk': 0.14, Dormant: 0.12 },
  },
  {
    id: 'cli_aster',
    name: 'Aster Home',
    brand: 'Aster',
    industry: 'Home & Living',
    contactName: 'Kabir Sood',
    contactEmail: 'kabir@asterhome.in',
    contactPhone: '+91 98111 64290',
    locations: ['Jaipur — C-Scheme', 'New Delhi — Mehrauli'],
    timezone: 'Asia/Kolkata (IST)',
    tier: 'Growth',
    status: 'Paused',
    createdDaysAgo: 212,
    mrr: 55000,
    initials: 'AH',
    brandColor: '#7c3aed',
    slug: 'aster',
    domain: 'asterhome.in',
    cities: ['Jaipur', 'New Delhi', 'Lucknow', 'Gurugram'],
    categories: ['Furniture', 'Decor', 'Bedding', 'Kitchen', 'Lighting'],
    baseAov: 4200,
    customerCount: 90,
    completedStages: 5,
    partialTasks: 0,
    personaWeights: { VIP: 0.14, Loyal: 0.28, New: 0.14, 'At Risk': 0.2, Dormant: 0.24 },
  },
]

const STAGE_TEMPLATES: Array<{
  id: OnboardingStage['id']
  title: string
  description: string
  tasks: string[]
}> = [
  {
    id: 'account',
    title: 'Account Setup',
    description: 'Provision the workspace, brand profile and access model.',
    tasks: [
      'Workspace provisioned and subdomain assigned',
      'Brand profile, logo and tone of voice configured',
      'Team roles and permissions assigned',
      'Billing and contract details confirmed',
    ],
  },
  {
    id: 'data',
    title: 'Data Integration',
    description: 'Connect commerce, POS and warehouse sources with clean identity keys.',
    tasks: [
      'POS connector authenticated',
      'Historical order backfill (12 months) validated',
      'Customer identity resolution rules approved',
      'Webhook signature verification tested',
    ],
  },
  {
    id: 'segments',
    title: 'Customer Segmentation',
    description: 'Translate the brand’s lifecycle model into live audience rules.',
    tasks: [
      'RFM thresholds agreed with growth team',
      'Segment definitions mapped to business goals',
      'First audience sample QA’d against source data',
      'Suppression and consent lists uploaded',
    ],
  },
  {
    id: 'campaigns',
    title: 'Campaign Configuration',
    description: 'Prepare channels, templates and the first approved journey.',
    tasks: [
      'WhatsApp sender and templates approved',
      'Email sending domain authenticated (SPF/DKIM)',
      'Offer and creative templates reviewed',
      'Test campaign approved by brand team',
    ],
  },
  {
    id: 'golive',
    title: 'Go Live',
    description: 'Run the launch review and hand over the operating rhythm.',
    tasks: [
      'Final data quality audit completed',
      'Runbook and escalation path shared',
      'Campaign calendar signed off',
      'Go-live review completed with stakeholders',
    ],
  },
]

export function createOnboardingStages(): OnboardingStage[] {
  return STAGE_TEMPLATES.map((stage) => ({
    id: stage.id,
    title: stage.title,
    description: stage.description,
    tasks: stage.tasks.map((label, taskIndex) => ({
      id: `${stage.id}_${taskIndex}_${Math.random().toString(36).slice(2, 6)}`,
      label,
      done: false,
    })),
  }))
}

function buildOnboarding(seed: ClientSeed, now: Date): OnboardingStage[] {
  return STAGE_TEMPLATES.map((stage, stageIndex) => {
    const complete = stageIndex < seed.completedStages
    const isPartial = stageIndex === seed.completedStages
    return {
      id: stage.id,
      title: stage.title,
      description: stage.description,
      completedAt: complete
        ? addDays(now, -(seed.createdDaysAgo - (stageIndex + 1) * 5)).toISOString()
        : undefined,
      tasks: stage.tasks.map((label, taskIndex) => ({
        id: `${seed.id}_${stage.id}_${taskIndex}`,
        label,
        done: complete || (isPartial && taskIndex < seed.partialTasks),
      })),
    }
  })
}

function personaList(count: number, weights: Record<Persona, number>, random: () => number): Persona[] {
  const entries = Object.entries(weights) as Array<[Persona, number]>
  const result: Persona[] = []
  for (const [persona, weight] of entries) {
    const n = Math.round(count * weight)
    for (let i = 0; i < n; i++) result.push(persona)
  }
  while (result.length < count) result.push('Loyal')
  result.length = count
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function personaPlan(persona: Persona, random: () => number) {
  switch (persona) {
    case 'VIP':
      return {
        orders: 6 + Math.floor(random() * 4),
        lastDays: 2 + random() * 24,
        joinedDays: 160 + random() * 650,
        spend: 1.35 + random() * 0.3,
      }
    case 'Loyal':
      return {
        orders: 3 + Math.floor(random() * 4),
        lastDays: 3 + random() * 50,
        joinedDays: 100 + random() * 620,
        spend: 0.9 + random() * 0.28,
      }
    case 'New':
      return {
        orders: 1 + Math.floor(random() * 2),
        lastDays: 1 + random() * 12,
        joinedDays: 3 + random() * 36,
        spend: 0.8 + random() * 0.25,
      }
    case 'At Risk':
      return {
        orders: 2 + Math.floor(random() * 3),
        lastDays: 65 + random() * 45,
        joinedDays: 180 + random() * 700,
        spend: 0.85 + random() * 0.25,
      }
    default:
      return {
        orders: 1 + Math.floor(random() * 3),
        lastDays: 130 + random() * 180,
        joinedDays: 260 + random() * 880,
        spend: 0.75 + random() * 0.25,
      }
  }
}

function emailDomain(seed: ClientSeed) {
  return seed.domain
}

function buildCustomers(seed: ClientSeed, now: Date) {
  const random = mulberry32(hashString(`${seed.id}-customers`))
  const personas = personaList(seed.customerCount, seed.personaWeights, random)
  const customers: Customer[] = []
  const orders: Order[] = []
  const usedEmails = new Set<string>()

  personas.forEach((persona, index) => {
    const first = pick(random, FIRST_NAMES)
    const last = pick(random, LAST_NAMES)
    const plan = personaPlan(persona, random)
    const joinedDays = Math.max(2, plan.joinedDays)
    const joinedAt = addDays(now, -joinedDays)
    joinedAt.setHours(9 + Math.floor(random() * 11), Math.floor(random() * 60), 0, 0)

    const lastDays = Math.min(plan.lastDays, joinedDays - 0.4)
    const lastPurchase = addDays(now, -Math.max(0.4, lastDays))
    lastPurchase.setHours(10 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0)

    const emailBase = `${first.toLowerCase()}.${last.toLowerCase()}`
    let email = `${emailBase}@${emailDomain(seed)}`
    let suffix = 1
    while (usedEmails.has(email)) {
      suffix += 1
      email = `${emailBase}${suffix}@${emailDomain(seed)}`
    }
    usedEmails.add(email)

    const customer: Customer = {
      id: `cus_${seed.slug}_${String(index + 1).padStart(4, '0')}`,
      clientId: seed.id,
      name: `${first} ${last}`,
      email,
      phone: `+91 9${Math.floor(100000000 + random() * 899999999)}`.replace(/(\+91 9\d{4})(\d{5})/, '$1 $2'),
      city: pick(random, seed.cities),
      joinedAt: joinedAt.toISOString(),
      channel: pick(random, ['WhatsApp', 'WhatsApp', 'Email', 'Email', 'SMS']),
      tags: [
        persona === 'VIP'
          ? 'High LTV'
          : persona === 'At Risk'
            ? 'Lapsed 60d'
            : persona === 'Dormant'
              ? 'Win-back candidate'
              : persona === 'New'
                ? 'Recent signup'
                : 'Repeat buyer',
        pick(random, seed.categories),
      ],
    }
    customers.push(customer)

    const orderCount = plan.orders
    const orderDates: Date[] = []
    const spanStart = joinedAt.getTime() + 86_400_000
    const spanEnd = lastPurchase.getTime()
    if (spanEnd <= spanStart) {
      for (let i = 0; i < orderCount; i++) orderDates.push(new Date(spanEnd - i * 86_400_000))
    } else {
      for (let i = 0; i < orderCount; i++) {
        const ratio = (i + 1) / orderCount
        const jitter = (random() - 0.5) * (spanEnd - spanStart) * 0.18
        const timestamp = Math.min(spanEnd, spanStart + (spanEnd - spanStart) * ratio + jitter)
        orderDates.push(new Date(timestamp))
      }
      orderDates[orderDates.length - 1] = new Date(spanEnd)
    }

    orderDates.sort((a, b) => a.getTime() - b.getTime())
    orderDates.forEach((date, orderIndex) => {
      const amount = Math.round((seed.baseAov * plan.spend * (0.72 + random() * 0.62)) / 10) * 10
      const channel: OrderChannel = pick(random, ['Online', 'Online', 'In-store', 'In-store', 'App'])
      orders.push({
        id: `ord_${seed.slug}_${String(orders.length + 1).padStart(5, '0')}`,
        clientId: seed.id,
        customerId: customer.id,
        date: date.toISOString(),
        amount,
        channel,
        items: 1 + Math.floor(random() * 5),
        category: pick(random, seed.categories),
      })
      void orderIndex
    })
  })

  return { customers, orders }
}

function buildActivity(): ActivityEntry[] {
  const now = new Date()
  const entries: Array<Omit<ActivityEntry, 'id' | 'at'> & { hoursAgo: number }> = [
    {
      clientId: 'cli_northstar',
      type: 'campaign',
      title: 'Denim Drop campaign is live',
      description: 'WhatsApp campaign sent to 142 Loyal customers. 58% of audience reached so far.',
      actor: 'Aarav Mehta',
      hoursAgo: 2,
    },
    {
      clientId: 'cli_urbanbite',
      type: 'integration',
      title: 'POS sync failure detected',
      description: 'UrbanBite POS Bridge returned HTTP 500 on the 18:00 outlet sync. Retry queued.',
      actor: 'System monitor',
      hoursAgo: 4,
    },
    {
      clientId: 'cli_pulse',
      type: 'onboarding',
      title: 'Segmentation QA started',
      description: 'Pulse Athletics completed data integration and began first audience validation.',
      actor: 'Ananya Deshpande',
      hoursAgo: 7,
    },
    {
      clientId: 'cli_northstar',
      type: 'support',
      title: 'Critical ticket updated',
      description: 'TKT-1042 “POS orders missing from 6 PM sync” moved to In Progress.',
      actor: 'Aarav Mehta',
      hoursAgo: 9,
    },
    {
      clientId: 'cli_urbanbite',
      type: 'campaign',
      title: 'Lapsed diners campaign launched',
      description: 'Email win-back campaign sent to 96 Dormant diners with a 15% return offer.',
      actor: 'Rahul Menon',
      hoursAgo: 22,
    },
    {
      clientId: 'cli_aster',
      type: 'client',
      title: 'Workspace paused',
      description: 'Aster Home paused campaigns while their new catalogue migration completes.',
      actor: 'Kabir Sood',
      hoursAgo: 30,
    },
    {
      clientId: 'cli_northstar',
      type: 'onboarding',
      title: 'Quarterly data audit passed',
      description: 'Identity resolution coverage held at 97.8% across 420 customer profiles.',
      actor: 'System monitor',
      hoursAgo: 52,
    },
    {
      clientId: 'cli_pulse',
      type: 'support',
      title: 'Onboarding ticket raised',
      description: 'POS connector credentials requested for the Hyderabad Jubilee Hills store.',
      actor: 'Ananya Deshpande',
      hoursAgo: 68,
    },
    {
      clientId: 'cli_urbanbite',
      type: 'integration',
      title: 'Warehouse sync recovered',
      description: 'Customer Warehouse Sync completed a full reconciliation after a rate-limit warning.',
      actor: 'System monitor',
      hoursAgo: 76,
    },
    {
      clientId: 'cli_northstar',
      type: 'campaign',
      title: 'Winter Edit campaign completed',
      description: '₹61.2K attributed revenue across 48 conversions. ROI 148%.',
      actor: 'Aarav Mehta',
      hoursAgo: 98,
    },
    {
      clientId: 'cli_aster',
      type: 'support',
      title: 'Timezone issue resolved',
      description: 'Order timestamps aligned to Asia/Kolkata after warehouse transform update.',
      actor: 'Aarav Mehta',
      hoursAgo: 120,
    },
    {
      clientId: 'cli_urbanbite',
      type: 'client',
      title: 'New outlet added',
      description: 'UrbanBite Whitefield added to location mapping and POS routing.',
      actor: 'Rahul Menon',
      hoursAgo: 150,
    },
  ]
  return entries
    .map((entry) => {
      const { hoursAgo, ...rest } = entry
      return {
        id: uid('act'),
        at: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
        ...rest,
      }
    })
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
}

interface CampaignTemplate {
  clientId: string
  name: string
  channel: Campaign['channel']
  objective: Campaign['objective']
  segment: Segment
  status: CampaignStatus
  offer: string
  notes: string
  createdDaysAgo: number
  launchedDaysAgo?: number
  scheduledInDays?: number
  targetRoi: number
  progress?: number
}

const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    clientId: 'cli_northstar',
    name: 'Winter Edit — Early Access',
    channel: 'WhatsApp',
    objective: 'Retention',
    segment: 'VIP',
    status: 'Completed',
    offer: '48-hour early access + complimentary styling session',
    notes: 'Top-performing winter campaign. Creative featured the wool capsule and limited-run coats.',
    createdDaysAgo: 34,
    launchedDaysAgo: 27,
    targetRoi: 1.48,
  },
  {
    clientId: 'cli_northstar',
    name: 'Cart Recovery — Festive',
    channel: 'Email',
    objective: 'Win-back',
    segment: 'At Risk',
    status: 'Completed',
    offer: 'Free express shipping on saved carts',
    notes: 'Three-email sequence. Second touch drove the majority of recovered carts.',
    createdDaysAgo: 52,
    launchedDaysAgo: 44,
    targetRoi: 0.82,
  },
  {
    clientId: 'cli_northstar',
    name: 'Loyalty Tier Upgrade',
    channel: 'SMS',
    objective: 'Loyalty',
    segment: 'Loyal',
    status: 'Completed',
    offer: 'Tier upgrade preview + 500 bonus points',
    notes: 'SMS used as a low-cost nudge. High open rate, modest conversion.',
    createdDaysAgo: 71,
    launchedDaysAgo: 63,
    targetRoi: 0.55,
  },
  {
    clientId: 'cli_northstar',
    name: 'Denim Drop — Loyal First',
    channel: 'WhatsApp',
    objective: 'Upsell',
    segment: 'Loyal',
    status: 'Active',
    offer: 'First look at the new denim collection',
    notes: 'Audience is being sent in two waves. Wave 2 scheduled for tomorrow morning.',
    createdDaysAgo: 9,
    launchedDaysAgo: 4,
    targetRoi: 0.94,
    progress: 0.58,
  },
  {
    clientId: 'cli_northstar',
    name: 'Win-back: 90-Day Lapsed',
    channel: 'Email',
    objective: 'Win-back',
    segment: 'Dormant',
    status: 'Scheduled',
    offer: '₹750 off a purchase above ₹4,000',
    notes: 'Suppression list applied for customers contacted in the last 14 days.',
    createdDaysAgo: 3,
    scheduledInDays: 3,
    targetRoi: 0.72,
  },
  {
    clientId: 'cli_northstar',
    name: 'Republic Day Preview',
    channel: 'WhatsApp',
    objective: 'Retention',
    segment: 'VIP',
    status: 'Scheduled',
    offer: 'Private preview + priority store pickup',
    notes: 'Awaiting final creative approval from the Northstar brand team.',
    createdDaysAgo: 2,
    scheduledInDays: 6,
    targetRoi: 1.25,
  },
  {
    clientId: 'cli_northstar',
    name: 'First Purchase Nudge',
    channel: 'Email',
    objective: 'Acquisition',
    segment: 'New',
    status: 'Draft',
    offer: '10% off the first order',
    notes: 'Welcome journey step 2. Needs email template sign-off.',
    createdDaysAgo: 1,
    targetRoi: 0.65,
  },
  {
    clientId: 'cli_northstar',
    name: 'Store Visit Reward',
    channel: 'SMS',
    objective: 'Retention',
    segment: 'Loyal',
    status: 'Draft',
    offer: 'Double loyalty points on in-store purchases this weekend',
    notes: 'Depends on the POS offer code being configured.',
    createdDaysAgo: 1,
    targetRoi: 0.5,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'Weekend Chef’s Table',
    channel: 'WhatsApp',
    objective: 'Loyalty',
    segment: 'VIP',
    status: 'Completed',
    offer: 'Complimentary chef’s tasting course',
    notes: 'Reservation-led campaign. 74% of conversions booked within 24 hours.',
    createdDaysAgo: 31,
    launchedDaysAgo: 25,
    targetRoi: 1.42,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'Midweek Combo Drop',
    channel: 'SMS',
    objective: 'Upsell',
    segment: 'Loyal',
    status: 'Completed',
    offer: '₹200 off the new midweek combo',
    notes: 'Strong lunch-time performance across the Koramangala outlet.',
    createdDaysAgo: 46,
    launchedDaysAgo: 39,
    targetRoi: 0.9,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'Lapsed Diners Win-back',
    channel: 'Email',
    objective: 'Win-back',
    segment: 'Dormant',
    status: 'Active',
    offer: '15% off your next table booking',
    notes: 'Wave 1 delivered. Monitoring bookings attributed to the unique code.',
    createdDaysAgo: 8,
    launchedDaysAgo: 5,
    targetRoi: 0.62,
    progress: 0.49,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'New Menu Launch',
    channel: 'WhatsApp',
    objective: 'Acquisition',
    segment: 'New',
    status: 'Scheduled',
    offer: 'Free dessert with the new menu',
    notes: 'Scheduled for Friday lunch. Creative approved by the marketing lead.',
    createdDaysAgo: 2,
    scheduledInDays: 2,
    targetRoi: 0.78,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'Happy Hours at UrbanBite',
    channel: 'Email',
    objective: 'Retention',
    segment: 'At Risk',
    status: 'Draft',
    offer: '1+1 on selected beverages, 4–7 PM',
    notes: 'Waiting on outlet-level offer availability.',
    createdDaysAgo: 1,
    targetRoi: 0.55,
  },
  {
    clientId: 'cli_urbanbite',
    name: 'Birthday Dessert on Us',
    channel: 'WhatsApp',
    objective: 'Loyalty',
    segment: 'VIP',
    status: 'Completed',
    offer: 'Complimentary birthday dessert',
    notes: 'Trigger-based campaign. Highest repeat booking rate this quarter.',
    createdDaysAgo: 62,
    launchedDaysAgo: 55,
    targetRoi: 1.95,
  },
  {
    clientId: 'cli_pulse',
    name: 'Run Club Early Access',
    channel: 'Email',
    objective: 'Retention',
    segment: 'Loyal',
    status: 'Completed',
    offer: 'Early access to the sprint training collection',
    notes: 'Pilot campaign during onboarding. Small audience, strong engagement.',
    createdDaysAgo: 18,
    launchedDaysAgo: 12,
    targetRoi: 0.68,
  },
  {
    clientId: 'cli_pulse',
    name: 'Sprint Season Launch',
    channel: 'WhatsApp',
    objective: 'Upsell',
    segment: 'VIP',
    status: 'Active',
    offer: 'Bundle offer on sprint spikes + recovery kit',
    notes: 'First full WhatsApp send. Template approved on the second attempt.',
    createdDaysAgo: 6,
    launchedDaysAgo: 2,
    targetRoi: 0.85,
    progress: 0.42,
  },
  {
    clientId: 'cli_pulse',
    name: 'Win-back: Lapsed Runners',
    channel: 'Email',
    objective: 'Win-back',
    segment: 'Dormant',
    status: 'Draft',
    offer: '15% off running essentials',
    notes: 'Needs suppression review before scheduling.',
    createdDaysAgo: 1,
    targetRoi: 0.6,
  },
  {
    clientId: 'cli_pulse',
    name: 'New Member Welcome',
    channel: 'SMS',
    objective: 'Acquisition',
    segment: 'New',
    status: 'Scheduled',
    offer: 'Welcome reward: free gait analysis',
    notes: 'Scheduled after the Hyderabad store go-live.',
    createdDaysAgo: 1,
    scheduledInDays: 8,
    targetRoi: 0.5,
  },
  {
    clientId: 'cli_aster',
    name: 'Festive Home Edit',
    channel: 'Email',
    objective: 'Retention',
    segment: 'VIP',
    status: 'Completed',
    offer: 'Private preview of the festive collection',
    notes: 'Paused account. Campaign completed before the catalogue migration.',
    createdDaysAgo: 84,
    launchedDaysAgo: 77,
    targetRoi: 1.1,
  },
  {
    clientId: 'cli_aster',
    name: 'Decor Restock Alert',
    channel: 'WhatsApp',
    objective: 'Upsell',
    segment: 'Loyal',
    status: 'Completed',
    offer: 'Back-in-stock alert for best-selling lamps',
    notes: 'High intent audience. Restock sold through in 36 hours.',
    createdDaysAgo: 67,
    launchedDaysAgo: 61,
    targetRoi: 1.32,
  },
  {
    clientId: 'cli_aster',
    name: 'Win-back: Quiet Homes',
    channel: 'Email',
    objective: 'Win-back',
    segment: 'Dormant',
    status: 'Draft',
    offer: '₹1,000 off orders above ₹8,000',
    notes: 'On hold until the workspace resumes in January.',
    createdDaysAgo: 28,
    targetRoi: 0.48,
  },
]

function channelRates(channel: Campaign['channel']) {
  if (channel === 'WhatsApp') return { open: 0.74, click: 0.19, conversion: 0.28 }
  if (channel === 'Email') return { open: 0.46, click: 0.13, conversion: 0.22 }
  return { open: 0.88, click: 0.06, conversion: 0.18 }
}

function buildCampaigns(
  customers: Customer[],
  orders: Order[],
  now: Date,
): Campaign[] {
  return CAMPAIGN_TEMPLATES.map((template, index) => {
    const random = mulberry32(hashString(`${template.clientId}-${template.name}-${index}`))
    const clientCustomers = customers.filter((customer) => customer.clientId === template.clientId)
    const stats = clientCustomers.map((customer) => getCustomerStats(customer, orders, now))
    const audienceSize = stats.filter((stat) => stat.segment === template.segment).length
    const avgOrderValue =
      orders.filter((order) => order.clientId === template.clientId).reduce((sum, order) => sum + order.amount, 0) /
      Math.max(1, orders.filter((order) => order.clientId === template.clientId).length)
    const rates = channelRates(template.channel)
    const reach = Math.round(audienceSize * (0.84 + random() * 0.12))
    const opens = Math.round(reach * rates.open * (0.9 + random() * 0.18))
    const clicks = Math.round(opens * rates.click * (0.85 + random() * 0.3))
    const conversions = clicks > 2 ? Math.max(1, Math.round(clicks * rates.conversion * (0.8 + random() * 0.4))) : 0
    const revenue = Math.round((conversions * avgOrderValue * (1.9 + random() * 0.7)) / 10) * 10
    const budget = Math.max(2500, Math.round(revenue / (1 + template.targetRoi) / 500) * 500)
    const factor = template.status === 'Active' ? (template.progress ?? 0.55) : 1
    const fullMetrics: CampaignMetrics = {
      reach,
      opens,
      clicks,
      conversions,
      revenue,
    }
    const metrics: CampaignMetrics =
      template.status === 'Draft' || template.status === 'Scheduled'
        ? { reach: 0, opens: 0, clicks: 0, conversions: 0, revenue: 0 }
        : {
            reach: Math.round(fullMetrics.reach * factor),
            opens: Math.round(fullMetrics.opens * factor),
            clicks: Math.round(fullMetrics.clicks * factor),
            conversions: Math.round(fullMetrics.conversions * factor),
            revenue: Math.round(fullMetrics.revenue * factor),
          }
    const createdAt = addDays(now, -template.createdDaysAgo).toISOString()
    return {
      id: `cmp_${String(index + 1).padStart(3, '0')}`,
      clientId: template.clientId,
      name: template.name,
      channel: template.channel,
      objective: template.objective,
      segment: template.segment,
      status: template.status,
      budget,
      offer: template.offer,
      notes: template.notes,
      createdAt,
      scheduledAt:
        template.status === 'Scheduled' && template.scheduledInDays !== undefined
          ? addDays(now, template.scheduledInDays).toISOString()
          : undefined,
      launchedAt:
        template.launchedDaysAgo !== undefined
          ? addDays(now, -template.launchedDaysAgo).toISOString()
          : undefined,
      completedAt:
        template.status === 'Completed' && template.launchedDaysAgo !== undefined
          ? addDays(now, -(template.launchedDaysAgo - 7)).toISOString()
          : undefined,
      audienceSize,
      metrics,
    }
  })
}

const INTEGRATION_SPECS: Array<{
  type: IntegrationType
  name: (seed: ClientSeed) => string
  endpoint: (seed: ClientSeed) => string
  authType: string
  description: string
  baseLatency: number
  endpoints: Integration['endpoints']
  events: string[]
}> = [
  {
    type: 'REST API',
    name: (seed) => `${seed.brand} Commerce API`,
    endpoint: (seed) => `https://api.${seed.domain}/v2`,
    authType: 'OAuth 2.0 · client credentials',
    description: 'Real-time customer and order reads from the commerce platform.',
    baseLatency: 142,
    endpoints: [
      { method: 'GET', path: '/customers', description: 'Paginated customer profiles with updated_since cursor' },
      { method: 'GET', path: '/orders', description: 'Order history with line-item detail' },
      { method: 'POST', path: '/events', description: 'Ingest behavioural and transactional events' },
      { method: 'GET', path: '/health', description: 'Connector and credential health check' },
    ],
    events: ['customer.sync', 'order.fetch', 'event.ingest', 'health.check'],
  },
  {
    type: 'Webhook',
    name: () => 'Loyalty Event Relay',
    endpoint: (seed) => `https://hooks.orbitdesk.app/${seed.slug}`,
    authType: 'HMAC-SHA256 signature',
    description: 'Signed webhook delivery for loyalty and lifecycle events.',
    baseLatency: 88,
    endpoints: [
      { method: 'POST', path: '/events', description: 'Receive signed lifecycle events' },
      { method: 'POST', path: '/events/replay', description: 'Replay a failed event by event_id' },
      { method: 'GET', path: '/subscriptions', description: 'List active webhook subscriptions' },
    ],
    events: ['loyalty.tier.changed', 'customer.created', 'order.completed', 'segment.entered'],
  },
  {
    type: 'POS',
    name: (seed) => `${seed.brand} POS Bridge`,
    endpoint: (seed) => `https://pos.${seed.domain}/sync`,
    authType: 'API key + IP allowlist',
    description: 'Store-level transaction sync from the point-of-sale system.',
    baseLatency: 312,
    endpoints: [
      { method: 'POST', path: '/transactions', description: 'Push completed in-store transactions' },
      { method: 'GET', path: '/outlets', description: 'Outlet and register mapping' },
      { method: 'POST', path: '/transactions/retry', description: 'Retry a rejected transaction batch' },
    ],
    events: ['pos.transaction.sync', 'outlet.mapping', 'batch.reconcile'],
  },
  {
    type: 'Customer Database',
    name: () => 'Customer Warehouse Sync',
    endpoint: (seed) => `postgres://warehouse.${seed.slug}.internal:5432/crm`,
    authType: 'TLS + service account',
    description: 'Nightly warehouse sync for historical cohorts and attribution.',
    baseLatency: 1240,
    endpoints: [
      { method: 'GET', path: '/v1/profiles', description: 'Delta export of unified customer profiles' },
      { method: 'POST', path: '/v1/cohorts', description: 'Write campaign cohort membership' },
      { method: 'GET', path: '/v1/audit', description: 'Row-level sync audit trail' },
    ],
    events: ['warehouse.delta', 'cohort.write', 'audit.export'],
  },
]

const INTEGRATION_STATUS: Record<string, IntegrationStatus[]> = {
  cli_northstar: ['connected', 'warning', 'connected', 'connected'],
  cli_urbanbite: ['connected', 'connected', 'failed', 'warning'],
  cli_pulse: ['warning', 'connected', 'connected', 'failed'],
  cli_aster: ['connected', 'connected', 'warning', 'connected'],
}

const ERROR_SAMPLES = [
  {
    statusCode: 429,
    errorCode: 'RATE_LIMITED',
    message: 'Rate limit exceeded for client credentials — retry after 30 seconds.',
    retryable: true,
  },
  {
    statusCode: 422,
    errorCode: 'SCHEMA_VALIDATION',
    message: 'Field customer.phone failed E.164 validation. Expected format: +919XXXXXXXXX.',
    retryable: true,
  },
  {
    statusCode: 500,
    errorCode: 'UPSTREAM_UNAVAILABLE',
    message: 'Upstream POS gateway returned 500 after 2 attempts.',
    retryable: true,
  },
  {
    statusCode: 401,
    errorCode: 'INVALID_SIGNATURE',
    message: 'HMAC signature mismatch. Verify the signing secret and raw request body.',
    retryable: false,
  },
]

function successCode(type: IntegrationType, random: () => number) {
  if (type === 'Webhook') return 202
  if (type === 'POS') return random() > 0.4 ? 201 : 200
  if (type === 'Customer Database') return 200
  return random() > 0.3 ? 200 : 201
}

function buildIntegrations(customers: Customer[], now: Date): Integration[] {
  const integrations: Integration[] = []
  CLIENT_SEEDS.forEach((seed) => {
    const clientCustomers = customers.filter((customer) => customer.clientId === seed.id)
    INTEGRATION_SPECS.forEach((spec, specIndex) => {
      const random = mulberry32(hashString(`${seed.id}-${spec.type}-integration`))
      const status = INTEGRATION_STATUS[seed.id]?.[specIndex] ?? 'connected'
      const logs: IntegrationLog[] = []
      const logCount = 11
      for (let i = logCount - 1; i >= 0; i--) {
        const hoursAgo = i * 2.6 + random() * 1.5
        const at = new Date(now.getTime() - hoursAgo * 3_600_000)
        const event = pick(random, spec.events)
        const failing = i < 2 && status !== 'connected'
        const useError = status === 'failed' ? ERROR_SAMPLES[i === 0 ? 2 : 3] : ERROR_SAMPLES[i === 0 ? 0 : 1]
        const resolved = i === 1 && random() > 0.6
        const statusCode = failing && !resolved ? useError.statusCode : successCode(spec.type, random)
        const ok = statusCode < 300
        const latency = ok
          ? Math.round(spec.baseLatency * (0.7 + random() * 0.7))
          : Math.round(120 + random() * 1800)
        logs.push({
          id: `log_${seed.slug}_${specIndex}_${String(i).padStart(3, '0')}`,
          at: at.toISOString(),
          method: spec.type === 'Customer Database' ? 'GET' : pick(random, ['POST', 'GET', 'POST', 'PATCH']),
          path: pick(random, spec.endpoints).path,
          statusCode,
          latencyMs: latency,
          event,
          requestBody:
            spec.type === 'Webhook'
              ? JSON.stringify(
                  {
                    event,
                    event_id: `evt_${Math.floor(random() * 900000 + 100000)}`,
                    occurred_at: at.toISOString(),
                    data: {
                      customer_id: clientCustomers[Math.floor(random() * clientCustomers.length)]?.id ?? 'cus_unknown',
                      client_id: seed.id,
                    },
                  },
                  null,
                  2,
                )
              : spec.type === 'POS'
                ? JSON.stringify(
                    {
                      outlet_id: `outlet_${Math.floor(random() * 8 + 1)}`,
                      register_id: `reg_${Math.floor(random() * 4 + 1)}`,
                      transaction_count: Math.floor(random() * 18 + 2),
                      synced_at: at.toISOString(),
                    },
                    null,
                    2,
                  )
                : undefined,
          responseBody: ok
            ? JSON.stringify(
                {
                  ok: true,
                  event,
                  received_at: at.toISOString(),
                  processed: Math.floor(random() * 18 + 1),
                  request_id: `req_${Math.floor(random() * 9000000 + 1000000)}`,
                },
                null,
                2,
              )
            : JSON.stringify(
                {
                  ok: false,
                  error: {
                    code: useError.errorCode,
                    message: useError.message,
                    request_id: `req_${Math.floor(random() * 9000000 + 1000000)}`,
                  },
                },
                null,
                2,
              ),
          errorCode: ok ? undefined : useError.errorCode,
          errorMessage: ok ? undefined : useError.message,
          retryable: ok ? false : useError.retryable,
          attempts: ok ? 1 : Math.floor(random() * 3) + 1,
          resolved: ok ? true : resolved,
        })
      }
      const orderedLogs = [...logs].reverse()
      const failedRecent = orderedLogs.slice(0, 2).some((log) => !log.resolved && log.statusCode >= 400)
      const finalStatus: IntegrationStatus =
        status === 'connected' ? 'connected' : failedRecent ? status : 'connected'
      const lastOk = orderedLogs.find((log) => log.resolved && log.statusCode < 300)
      integrations.push({
        id: `int_${seed.slug}_${specIndex + 1}`,
        clientId: seed.id,
        name: spec.name(seed),
        type: spec.type,
        status: finalStatus,
        endpoint: spec.endpoint(seed),
        authType: spec.authType,
        lastSyncAt: lastOk?.at ?? new Date(now.getTime() - 3_600_000).toISOString(),
        uptime:
          finalStatus === 'failed' ? 96.4 + random() * 1.6 : finalStatus === 'warning' ? 98.2 + random() * 1.2 : 99.72 + random() * 0.26,
        latencyMs: Math.round(spec.baseLatency * (0.85 + random() * 0.4)),
        description: spec.description,
        endpoints: spec.endpoints,
        logs: orderedLogs,
      })
    })
  })
  return integrations
}

function buildTickets(now: Date): Ticket[] {
  const at = (days: number, hours = 0) => new Date(now.getTime() - days * 86_400_000 - hours * 3_600_000).toISOString()
  const ticketSeeds: Array<Omit<Ticket, 'id' | 'createdAt' | 'updatedAt' | 'resolvedAt' | 'notes' | 'history'> & {
    createdDaysAgo: number
    updatedHoursAgo: number
    resolvedDaysAgo?: number
    notes: Array<{ author: string; body: string; hoursAgo: number; internal: boolean }>
  }> = [
    {
      clientId: 'cli_northstar',
      subject: 'POS orders missing from 18:00 sync',
      description:
        'The 18:00 IST POS batch for the Mumbai flagship did not appear in the CRM. Approximately 34 transactions are missing from yesterday’s revenue view. The connector shows Connected but the last sync timestamp is stale.',
      priority: 'Critical',
      status: 'In Progress',
      assignee: 'Aarav Mehta',
      requester: 'Priya Nair · Northstar Fashion',
      tags: ['pos', 'sync', 'revenue'],
      createdDaysAgo: 1,
      updatedHoursAgo: 3,
      notes: [
        {
          author: 'Aarav Mehta',
          body: 'Reproduced the gap in the raw POS bridge logs. The batch was accepted upstream but the warehouse write timed out. I have queued a replay for the affected outlet and am watching the next sync.',
          hoursAgo: 4,
          internal: true,
        },
        {
          author: 'Priya Nair',
          body: 'Thanks Aarav — can you confirm whether the missing orders will be attributed to yesterday’s date once replayed? The store manager is reconciling daily numbers.',
          hoursAgo: 3,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_northstar',
      subject: 'WhatsApp template rejected in WABA review',
      description:
        'The “Republic Day Preview” template was rejected with a content policy error. We need to revise the copy before the scheduled send on Friday.',
      priority: 'High',
      status: 'Open',
      assignee: 'Unassigned',
      requester: 'Priya Nair · Northstar Fashion',
      tags: ['whatsapp', 'template', 'campaigns'],
      createdDaysAgo: 2,
      updatedHoursAgo: 7,
      notes: [
        {
          author: 'Priya Nair',
          body: 'Sharing the rejected template and screenshot with the implementation team. The offer wording may be too promotional for a utility template.',
          hoursAgo: 7,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_urbanbite',
      subject: 'Duplicate customer profiles after warehouse merge',
      description:
        'We are seeing duplicate profiles for customers who booked through the app and in-store. Around 60–80 profiles may be affected. Segment counts look inflated as a result.',
      priority: 'High',
      status: 'In Progress',
      assignee: 'Aarav Mehta',
      requester: 'Rahul Menon · UrbanBite',
      tags: ['identity', 'warehouse', 'segments'],
      createdDaysAgo: 3,
      updatedHoursAgo: 11,
      notes: [
        {
          author: 'Aarav Mehta',
          body: 'Identity resolution is currently matching on phone only for app bookings. I am adding a normalised email fallback and will run a dry merge on a sample of 50 profiles before applying it.',
          hoursAgo: 11,
          internal: true,
        },
        {
          author: 'Rahul Menon',
          body: 'Please exclude the loyalty test accounts from the merge. Happy to review the sample list before the full run.',
          hoursAgo: 9,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_urbanbite',
      subject: 'Webhook signature validation failing intermittently',
      description:
        'Loyalty webhook deliveries are failing signature validation for roughly 1 in 10 events. The signing secret has not changed. Could this be caused by payload transformation?',
      priority: 'Critical',
      status: 'Open',
      assignee: 'Unassigned',
      requester: 'Rahul Menon · UrbanBite',
      tags: ['webhooks', 'auth', 'api'],
      createdDaysAgo: 0,
      updatedHoursAgo: 2,
      notes: [
        {
          author: 'Rahul Menon',
          body: 'Attaching three failed event IDs and the raw payloads our middleware received. All failed events were retried and succeeded, which makes this harder to reproduce.',
          hoursAgo: 2,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_pulse',
      subject: 'Add Hyderabad outlet to segmentation rules',
      description:
        'The new Jubilee Hills outlet is connected to POS but is not included in the store-level segment filters. Please add it to the outlet mapping and refresh audiences.',
      priority: 'Medium',
      status: 'Open',
      assignee: 'Unassigned',
      requester: 'Ananya Deshpande · Pulse Athletics',
      tags: ['onboarding', 'segments', 'outlets'],
      createdDaysAgo: 1,
      updatedHoursAgo: 16,
      notes: [],
    },
    {
      clientId: 'cli_northstar',
      subject: 'Campaign audience size differs from segment count',
      description:
        'The Denim Drop campaign preview shows 142 recipients while the Loyal segment card shows 150. Please confirm which number is correct before the second wave.',
      priority: 'Medium',
      status: 'Resolved',
      assignee: 'Aarav Mehta',
      requester: 'Priya Nair · Northstar Fashion',
      tags: ['campaigns', 'segments'],
      createdDaysAgo: 6,
      updatedHoursAgo: 30,
      resolvedDaysAgo: 4,
      notes: [
        {
          author: 'Aarav Mehta',
          body: 'The 8-customer difference is the consent suppression list plus customers contacted within the 14-day frequency cap. Both numbers are correct — I have added a tooltip to the campaign preview.',
          hoursAgo: 98,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_urbanbite',
      subject: 'Monthly data quality report request',
      description: 'Requesting the January data quality report including identity coverage, channel consent and segment drift.',
      priority: 'Low',
      status: 'Resolved',
      assignee: 'Aarav Mehta',
      requester: 'Rahul Menon · UrbanBite',
      tags: ['reporting', 'data-quality'],
      createdDaysAgo: 9,
      updatedHoursAgo: 150,
      resolvedDaysAgo: 7,
      notes: [
        {
          author: 'Aarav Mehta',
          body: 'Report shared. Identity coverage is 96.4%, WhatsApp consent 81.2%, and segment drift is within the agreed ±3% threshold.',
          hoursAgo: 168,
          internal: false,
        },
      ],
    },
    {
      clientId: 'cli_aster',
      subject: 'Order timestamps off by 5.5 hours',
      description: 'Warehouse orders are showing UTC timestamps instead of IST in the customer timeline. This is causing evening orders to appear on the previous day.',
      priority: 'Medium',
      status: 'Resolved',
      assignee: 'Aarav Mehta',
      requester: 'Kabir Sood · Aster Home',
      tags: ['warehouse', 'timezone', 'data'],
      createdDaysAgo: 18,
      updatedHoursAgo: 120,
      resolvedDaysAgo: 15,
      notes: [
        {
          author: 'Aarav Mehta',
          body: 'Root cause was the warehouse source column being read as UTC. Added an explicit Asia/Kolkata transform and backfilled 90 days of timestamps.',
          hoursAgo: 360,
          internal: true,
        },
      ],
    },
    {
      clientId: 'cli_pulse',
      subject: 'POS connector credentials for new outlet',
      description:
        'We need to provision a POS API key and allowlist the Hyderabad store IP before the connector can be tested. Please share the onboarding checklist owner.',
      priority: 'High',
      status: 'Open',
      assignee: 'Unassigned',
      requester: 'Ananya Deshpande · Pulse Athletics',
      tags: ['onboarding', 'pos', 'credentials'],
      createdDaysAgo: 2,
      updatedHoursAgo: 20,
      notes: [],
    },
    {
      clientId: 'cli_northstar',
      subject: 'Enable SMS fallback for WhatsApp campaigns',
      description: 'We would like SMS fallback for VIP customers when WhatsApp delivery fails. Please advise on the configuration and any template requirements.',
      priority: 'Low',
      status: 'Open',
      assignee: 'Unassigned',
      requester: 'Priya Nair · Northstar Fashion',
      tags: ['campaigns', 'sms', 'whatsapp'],
      createdDaysAgo: 4,
      updatedHoursAgo: 60,
      notes: [],
    },
  ]

  return ticketSeeds.map((seed, index) => {
    const createdAt = at(seed.createdDaysAgo)
    const updatedAt = at(0, seed.updatedHoursAgo)
    const notes = seed.notes.map((note) => ({
      id: uid('note'),
      author: note.author,
      body: note.body,
      at: at(0, note.hoursAgo),
      internal: note.internal,
    }))
    const history = [
      {
        id: uid('evt'),
        at: createdAt,
        label: 'Ticket created',
        actor: seed.requester.split(' · ')[0],
      },
      ...(seed.status !== 'Open'
        ? [{ id: uid('evt'), at: at(seed.createdDaysAgo, 5), label: `Status changed to ${seed.status}`, actor: seed.assignee }]
        : []),
      ...(seed.resolvedDaysAgo !== undefined
        ? [{ id: uid('evt'), at: at(seed.resolvedDaysAgo), label: 'Ticket resolved', actor: seed.assignee }]
        : []),
    ]
    return {
      ...seed,
      id: `tkt_${String(1041 + index)}`,
      createdAt,
      updatedAt,
      resolvedAt: seed.resolvedDaysAgo !== undefined ? at(seed.resolvedDaysAgo) : undefined,
      notes,
      history,
    }
  })
}

const KB_ARTICLES: KbArticle[] = [
  {
    id: 'kb_webhook_signature',
    title: 'Webhook signature verification (HMAC-SHA256)',
    category: 'API & Webhooks',
    excerpt:
      'A practical checklist for diagnosing INVALID_SIGNATURE errors, including raw-body handling and clock skew.',
    readMinutes: 5,
    updatedAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
    tags: ['webhooks', 'security', 'hmac', 'signature'],
    sections: [
      {
        heading: 'How the signature is calculated',
        body:
          'ORBITDESK signs every delivery with HMAC-SHA256 using the subscription signing secret. The signed payload is `${timestamp}.${raw_body}`.\n\n• Header: X-Orbitdesk-Signature: t=<unix_seconds>,v1=<hex_digest>\n• Reject requests older than 5 minutes to prevent replay.\n• Compare digests in constant time, never with a plain string equality check.',
      },
      {
        heading: 'Most common root causes',
        body:
          '1. The framework parsed and re-serialised the JSON body before verification. Verify against the raw bytes.\n2. The signing secret was rotated in the dashboard but not in the receiving service.\n3. A proxy (CDN, API gateway) modified or decompressed the body.\n4. The timestamp header was read as milliseconds instead of seconds.',
      },
      {
        heading: 'Debug sequence',
        body:
          '• Pull the failed event from Integrations → Webhook → Logs and copy the raw request body.\n• Recompute the digest locally with the current secret.\n• If it matches locally but not in production, inspect the proxy layer.\n• Retry the event after deploying the fix; successful retries are idempotent on event_id.',
      },
    ],
  },
  {
    id: 'kb_rate_limits',
    title: 'Diagnosing HTTP 429 rate limits on the Commerce API',
    category: 'API & Webhooks',
    excerpt:
      'Understand burst vs sustained limits, read the reset headers, and design a backoff that will not amplify failures.',
    readMinutes: 4,
    updatedAt: new Date(Date.now() - 15 * 86_400_000).toISOString(),
    tags: ['api', '429', 'rate-limit', 'backoff'],
    sections: [
      {
        heading: 'Read the headers first',
        body:
          'Every 429 response includes X-RateLimit-Limit, X-RateLimit-Remaining and Retry-After. The limit is per client credential and endpoint group, not per store.\n\nA burst of 20 requests in one second can trigger a 429 even when the daily quota is healthy.',
      },
      {
        heading: 'Recommended retry policy',
        body:
          '• Honour Retry-After when present.\n• Otherwise use exponential backoff with jitter: 1s, 2s, 4s, 8s, capped at 60s.\n• Maximum 5 attempts for background sync jobs.\n• Never retry a request that failed schema validation (422) without changing the payload.',
      },
      {
        heading: 'Preventing repeat incidents',
        body:
          'Batch reads with the updated_since cursor, cache reference data, and stagger warehouse jobs. For POS backfills, throttle to 8 requests/second per outlet. Review the API usage chart in Integrations before increasing sync frequency.',
      },
    ],
  },
  {
    id: 'kb_pos_golive',
    title: 'POS connector go-live checklist',
    category: 'Onboarding',
    excerpt:
      'The 12 checks we run before enabling a store-level POS sync, from outlet mapping to reconciliation sign-off.',
    readMinutes: 6,
    updatedAt: new Date(Date.now() - 21 * 86_400_000).toISOString(),
    tags: ['pos', 'onboarding', 'go-live', 'checklist'],
    sections: [
      {
        heading: 'Before the call',
        body:
          '• Confirm outlet IDs, register counts and store timezone.\n• Collect an API key with read + transaction scope.\n• Allowlist the connector egress IPs.\n• Agree the historical backfill window (default: 12 months).',
      },
      {
        heading: 'During the technical validation',
        body:
          '• Trigger one test transaction per register and confirm it appears in the CRM within 60 seconds.\n• Verify line items, tax, tender type and customer link.\n• Confirm that refunds arrive as negative amounts, not new sales.\n• Run a day-close reconciliation against the POS Z-report; variance must be under 0.5%.',
      },
      {
        heading: 'Sign-off',
        body:
          'Document the store manager owner, escalation contact and retry window. Schedule a 48-hour hypercare review. Only then move the onboarding stage to complete.',
      },
    ],
  },
  {
    id: 'kb_identity_merge',
    title: 'Identity resolution: merging duplicate customer profiles',
    category: 'Data & Segments',
    excerpt:
      'How to safely merge profiles without double-counting revenue or breaking consent records.',
    readMinutes: 7,
    updatedAt: new Date(Date.now() - 12 * 86_400_000).toISOString(),
    tags: ['identity', 'profiles', 'merge', 'consent'],
    sections: [
      {
        heading: 'Choose deterministic keys first',
        body:
          'Prefer a normalised phone number in E.164 format, then a lower-cased email, then a loyalty ID. Fuzzy name matching alone should never auto-merge profiles.\n\nRecord the match key and confidence score on the merge audit row.',
      },
      {
        heading: 'Dry run before writing',
        body:
          'Run the candidate query and export a sample of 50 merges. Check for shared phone numbers in families, shared store emails, and test accounts. Confirm the surviving profile is the one with the richest order history and the latest consent state.',
      },
      {
        heading: 'Consent and revenue rules',
        body:
          'Consent must be additive: a customer who opted out on one profile cannot be re-subscribed by a merge. Orders should be re-parented, not duplicated. Campaign attribution is recalculated after the merge job completes, so pause active sends for the affected audience.',
      },
    ],
  },
  {
    id: 'kb_rfm_segments',
    title: 'Designing RFM segments that the business will actually use',
    category: 'Data & Segments',
    excerpt:
      'Move from arbitrary thresholds to a lifecycle model tied to clear activation plays.',
    readMinutes: 6,
    updatedAt: new Date(Date.now() - 30 * 86_400_000).toISOString(),
    tags: ['segments', 'rfm', 'lifecycle'],
    sections: [
      {
        heading: 'Start with the decision, not the query',
        body:
          'Each segment needs an owner and a play. If nobody can name the action, the segment should not be in the operating model. A useful starter set is VIP, Loyal, New, At Risk and Dormant.',
      },
      {
        heading: 'Set thresholds from the data',
        body:
          'Use recency and frequency percentiles rather than round numbers. For fashion, a 90-day lapse may be normal; for quick-service dining, 30 days is already at risk. Re-baseline quarterly and version every definition change.',
      },
      {
        heading: 'Watch segment drift',
        body:
          'A healthy At Risk segment shrinks when win-back campaigns work. If Dormant grows for three consecutive weeks, inspect acquisition quality and the last purchase window. Track the share of revenue from each segment, not just headcount.',
      },
    ],
  },
  {
    id: 'kb_whatsapp_templates',
    title: 'WhatsApp template approval: common rejection reasons',
    category: 'Campaigns',
    excerpt:
      'Avoid promotional language in utility templates and prepare the right fallback when a template is rejected.',
    readMinutes: 5,
    updatedAt: new Date(Date.now() - 18 * 86_400_000).toISOString(),
    tags: ['whatsapp', 'templates', 'campaigns', 'compliance'],
    sections: [
      {
        heading: 'Category matters',
        body:
          'Utility templates should reference a specific transaction or account event. Marketing templates must be categorised as marketing and include opt-out handling. A promotional offer inside a utility template is the most common rejection reason.',
      },
      {
        heading: 'Copy rules that reduce friction',
        body:
          '• Keep variables at the end of sentences.\n• Provide sample values that look real.\n• Avoid excessive emojis, urgency claims and misleading free offers.\n• Include the brand name in the first line.\n• Do not ask for sensitive data such as card numbers or OTPs.',
      },
      {
        heading: 'Recovery path',
        body:
          'Revise and resubmit, or switch the scheduled campaign to Email/SMS so the send date is protected. Document the rejection reason in the campaign notes for the next review.',
      },
    ],
  },
  {
    id: 'kb_backfill',
    title: 'Backfilling 12 months of order history',
    category: 'Onboarding',
    excerpt:
      'A repeatable backfill plan that protects rate limits and keeps revenue reporting trustworthy.',
    readMinutes: 6,
    updatedAt: new Date(Date.now() - 25 * 86_400_000).toISOString(),
    tags: ['backfill', 'orders', 'onboarding', 'warehouse'],
    sections: [
      {
        heading: 'Scope and order',
        body:
          'Backfill customers first, then orders, then events. Use source created_at as the partition key and process oldest to newest. Keep an immutable raw landing table so you can replay without calling the source again.',
      },
      {
        heading: 'Checkpoints',
        body:
          'After each month, compare row counts, gross revenue and refund totals against the source report. Pause on variance above 0.5%. Log the cursor and checksum so a failed run can resume safely.',
      },
      {
        heading: 'Cutover',
        body:
          'When the backfill is complete, run a final delta sync, freeze writes for the cutover window, and enable the live webhook. Reconcile the first full day before declaring the integration live.',
      },
    ],
  },
  {
    id: 'kb_campaign_qa',
    title: 'Campaign QA: the pre-send checklist',
    category: 'Campaigns',
    excerpt:
      'Ten checks that catch audience, consent, link and personalisation errors before a campaign leaves the building.',
    readMinutes: 4,
    updatedAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    tags: ['campaigns', 'qa', 'consent', 'preview'],
    sections: [
      {
        heading: 'Audience and consent',
        body:
          '• Confirm the segment definition and last refresh time.\n• Apply the consent and suppression lists.\n• Check the frequency cap for the last 14 days.\n• Validate that the audience size matches the approved estimate within ±10%.',
      },
      {
        heading: 'Content and links',
        body:
          '• Preview with real customer data, including fallback values.\n• Test every deep link on iOS and Android.\n• Verify UTM parameters and the attribution window.\n• Check that the offer code is active and has a budget cap.',
      },
      {
        heading: 'Send control',
        body:
          'Send a 5% test wave first. Confirm delivery, open and click tracking, then release the remainder. Have a documented pause procedure in case the click-through rate deviates sharply from the forecast.',
      },
    ],
  },
]

export function createSeedState(): AppState {
  const now = new Date()
  const clients: Client[] = CLIENT_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    brand: seed.brand,
    industry: seed.industry,
    contactName: seed.contactName,
    contactEmail: seed.contactEmail,
    contactPhone: seed.contactPhone,
    locations: seed.locations,
    timezone: seed.timezone,
    tier: seed.tier,
    status: seed.status,
    createdAt: addDays(now, -seed.createdDaysAgo).toISOString(),
    mrr: seed.mrr,
    initials: seed.initials,
    brandColor: seed.brandColor,
    onboarding: buildOnboarding(seed, now),
  }))

  const customers: Customer[] = []
  const orders: Order[] = []
  CLIENT_SEEDS.forEach((seed) => {
    const built = buildCustomers(seed, now)
    customers.push(...built.customers)
    orders.push(...built.orders)
  })
  orders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const campaigns = buildCampaigns(customers, orders, now)
  const integrations = buildIntegrations(customers, now)
  const tickets = buildTickets(now)
  const activity = buildActivity()

  return {
    version: APP_VERSION,
    clients,
    customers,
    orders,
    campaigns,
    integrations,
    tickets,
    activity,
    settings: {
      workspace: {
        workspaceName: 'Orbitdesk Demo Workspace',
        timezone: 'Asia/Kolkata (IST)',
        dateFormat: 'DD MMM YYYY',
        weekStart: 'Monday',
        defaultLanding: 'overview',
        compactTables: false,
      },
      profile: {
        name: 'Aarav Mehta',
        email: 'aarav.mehta@orbitdesk.demo',
        role: 'Implementation & TAM Lead',
        avatarInitials: 'AM',
      },
      notifications: {
        campaignUpdates: true,
        integrationAlerts: true,
        supportTickets: true,
        weeklyDigest: true,
        productUpdates: false,
      },
    },
  }
}

export const KB_ARTICLES_SEED = KB_ARTICLES
export const CLIENT_SEED_LIST = CLIENT_SEEDS
