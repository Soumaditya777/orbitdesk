import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { clientProgress } from '@/lib/analytics'
import type { Client, ClientStatus, Industry } from '@/lib/types'
import { formatCompactCurrency, formatDate } from '@/lib/utils'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Progress,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
  useToast,
} from '@/components/ui'

const INDUSTRIES: Industry[] = ['Fashion Retail', 'Food & Beverage', 'Sports Retail', 'Beauty & Wellness', 'Home & Living']
const TIMEZONES = ['Asia/Kolkata (IST)', 'Asia/Dubai (GST)', 'Asia/Singapore (SGT)', 'Europe/London (GMT)', 'America/New_York (EST)']

type StatusFilter = 'All' | ClientStatus

interface FormState {
  name: string
  brand: string
  industry: Industry
  contactName: string
  contactEmail: string
  contactPhone: string
  locations: string
  timezone: string
  tier: Client['tier']
  mrr: string
}

const emptyForm: FormState = {
  name: '',
  brand: '',
  industry: 'Fashion Retail',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  locations: '',
  timezone: 'Asia/Kolkata (IST)',
  tier: 'Growth',
  mrr: '50000',
}

export function ClientFormDialog({
  open,
  onOpenChange,
  client,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  client?: Client
}) {
  const { createClient, updateClient } = useStore()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (client) {
      setForm({
        name: client.name,
        brand: client.brand,
        industry: client.industry,
        contactName: client.contactName,
        contactEmail: client.contactEmail,
        contactPhone: client.contactPhone,
        locations: client.locations.join(', '),
        timezone: client.timezone,
        tier: client.tier,
        mrr: String(client.mrr),
      })
    } else {
      setForm(emptyForm)
    }
  }, [open, client])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function submit() {
    const nextErrors: Partial<Record<keyof FormState, string>> = {}
    if (!form.name.trim()) nextErrors.name = 'Client name is required.'
    if (!form.brand.trim()) nextErrors.brand = 'Brand name is required.'
    if (!form.contactName.trim()) nextErrors.contactName = 'A primary contact is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) nextErrors.contactEmail = 'Enter a valid email address.'
    if (!form.locations.trim()) nextErrors.locations = 'Add at least one location.'
    if (form.mrr === '' || Number(form.mrr) < 0) nextErrors.mrr = 'Enter a valid monthly retainer.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    const locations = form.locations
      .split(',')
      .map((location) => location.trim())
      .filter(Boolean)
    window.setTimeout(() => {
      if (client) {
        updateClient(client.id, {
          name: form.name.trim(),
          brand: form.brand.trim(),
          industry: form.industry,
          contactName: form.contactName.trim(),
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim(),
          locations,
          timezone: form.timezone,
          tier: form.tier,
          mrr: Number(form.mrr),
        })
        toast({ title: 'Client updated', description: `${form.name} profile details were saved.` })
        onOpenChange(false)
      } else {
        const created = createClient({
          name: form.name.trim(),
          brand: form.brand.trim(),
          industry: form.industry,
          contactName: form.contactName.trim(),
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim(),
          locations,
          timezone: form.timezone,
          tier: form.tier,
          mrr: Number(form.mrr),
        })
        toast({ title: 'Client workspace created', description: `${created.name} is ready for implementation kickoff.` })
        onOpenChange(false)
        navigate(`/clients/${created.id}`)
      }
      setSaving(false)
    }, 450)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader
          title={client ? 'Edit client profile' : 'Create a client workspace'}
          description={
            client
              ? 'Update the brand, commercial and contact details for this implementation.'
              : 'Provision a new implementation workspace. Onboarding stages and checklist tasks are created automatically.'
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client name" error={errors.name}>
            <Input value={form.name} onChange={(event) => set('name', event.target.value)} placeholder="e.g. Northstar Fashion" />
          </Field>
          <Field label="Brand name" error={errors.brand}>
            <Input value={form.brand} onChange={(event) => set('brand', event.target.value)} placeholder="e.g. Northstar" />
          </Field>
          <Field label="Industry">
            <Select value={form.industry} onChange={(event) => set('industry', event.target.value as Industry)}>
              {INDUSTRIES.map((industry) => (
                <option key={industry} value={industry}>
                  {industry}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Commercial tier">
            <Select value={form.tier} onChange={(event) => set('tier', event.target.value as Client['tier'])}>
              {(['Enterprise', 'Growth', 'Starter'] as const).map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Primary contact" error={errors.contactName}>
            <Input value={form.contactName} onChange={(event) => set('contactName', event.target.value)} placeholder="Full name" />
          </Field>
          <Field label="Contact email" error={errors.contactEmail}>
            <Input
              type="email"
              value={form.contactEmail}
              onChange={(event) => set('contactEmail', event.target.value)}
              placeholder="name@brand.com"
            />
          </Field>
          <Field label="Contact phone">
            <Input value={form.contactPhone} onChange={(event) => set('contactPhone', event.target.value)} placeholder="+91 …" />
          </Field>
          <Field label="Timezone">
            <Select value={form.timezone} onChange={(event) => set('timezone', event.target.value)}>
              {TIMEZONES.map((timezone) => (
                <option key={timezone} value={timezone}>
                  {timezone}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Locations" hint="Comma-separated, e.g. Mumbai — Flagship, Delhi — Khan Market" error={errors.locations} className="sm:col-span-2">
            <Textarea
              value={form.locations}
              onChange={(event) => set('locations', event.target.value)}
              placeholder="Mumbai — Flagship, Bengaluru — Indiranagar"
              className="min-h-16"
            />
          </Field>
          <Field label="Monthly retainer (INR)" error={errors.mrr}>
            <Input type="number" min={0} value={form.mrr} onChange={(event) => set('mrr', event.target.value)} />
          </Field>
          <div className="flex items-end">
            <p className="text-[11px] leading-relaxed text-faint">
              Demo workspace · all commercial values are fictional and stored in your browser.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {client ? 'Save changes' : 'Create workspace'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ClientsPage() {
  const { state } = useStore()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('All')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Client | undefined>()

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return state.clients.filter((client) => {
      const matchesStatus = status === 'All' || client.status === status
      const matchesQuery =
        !search ||
        [client.name, client.brand, client.industry, client.contactName, client.contactEmail]
          .join(' ')
          .toLowerCase()
          .includes(search)
      return matchesStatus && matchesQuery
    })
  }, [state.clients, query, status])

  const counts = {
    All: state.clients.length,
    Live: state.clients.filter((client) => client.status === 'Live').length,
    Onboarding: state.clients.filter((client) => client.status === 'Onboarding').length,
    Paused: state.clients.filter((client) => client.status === 'Paused').length,
  }
  const portfolioMrr = state.clients.reduce((sum, client) => sum + client.mrr, 0)
  const totalCustomers = state.customers.length

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Client implementation"
        title="Clients & onboarding"
        description="Manage implementation workspaces, track go-live readiness and keep every retail brand moving through the onboarding checklist."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(undefined)
              setDialogOpen(true)
            }}
          >
            New client
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total clients', value: String(counts.All), icon: Building2, hint: 'Across the workspace' },
          { label: 'Live', value: String(counts.Live), icon: CheckCircle2, hint: 'Sending and syncing' },
          { label: 'Onboarding', value: String(counts.Onboarding), icon: Clock, hint: 'Implementation in flight' },
          { label: 'Portfolio MRR', value: formatCompactCurrency(portfolioMrr), icon: Sparkles, hint: `${totalCustomers} demo customers` },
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabBar
          tabs={(Object.keys(counts) as StatusFilter[]).map((key) => ({ value: key, label: key, count: counts[key] }))}
          value={status}
          onChange={setStatus}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search clients, contacts…"
            className="pl-8"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title="No clients match this view"
            description="Try a different status or search term, or create a new client workspace to begin onboarding."
            action={
              <Button
                icon={Plus}
                onClick={() => {
                  setEditing(undefined)
                  setDialogOpen(true)
                }}
              >
                New client
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((client) => {
            const progress = clientProgress(client)
            return (
              <Card key={client.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-lift">
                <div className="flex items-start gap-3 p-4 pb-3">
                  <Avatar initials={client.initials} color={client.brandColor} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-[14px] font-semibold tracking-[-0.01em] text-ink">{client.name}</h3>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {client.industry} · {client.tier}
                        </p>
                      </div>
                      <StatusBadge status={client.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone="neutral">Since {formatDate(client.createdAt, 'short')}</Badge>
                      <Badge tone="neutral">{client.locations.length} location{client.locations.length > 1 ? 's' : ''}</Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 px-4">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-medium text-ink-soft">Implementation</span>
                    <span className="tabular-nums text-muted">
                      {progress.stagesComplete}/5 stages · {progress.percent}%
                    </span>
                  </div>
                  <Progress
                    value={progress.percent}
                    tone={progress.percent === 100 ? 'success' : progress.percent >= 40 ? 'brand' : 'warning'}
                  />
                </div>

                <div className="mt-3 space-y-1.5 px-4 text-[11px]">
                  <p className="flex items-center gap-1.5 text-muted">
                    <Users className="h-3 w-3 text-faint" />
                    {client.contactName}
                    <span className="text-faint">· {client.contactEmail}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-muted">
                    <MapPin className="h-3 w-3 text-faint" />
                    <span className="line-clamp-1">{client.locations.join(' · ')}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-muted">
                    <Mail className="h-3 w-3 text-faint" />
                    {formatCompactCurrency(client.mrr)} monthly retainer
                  </p>
                </div>

                <div className="mt-auto flex items-center gap-2 border-t border-line px-4 py-2.5">
                  <Link to={`/clients/${client.id}`} className="flex-1">
                    <Button variant="subtle" size="sm" className="w-full justify-between">
                      {client.status === 'Onboarding' ? 'Continue onboarding' : 'Open workspace'}
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Edit ${client.name}`}
                    onClick={() => {
                      setEditing(client)
                      setDialogOpen(true)
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ClientFormDialog open={dialogOpen} onOpenChange={setDialogOpen} client={editing} />
    </div>
  )
}
