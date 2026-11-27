import { useEffect, useState } from 'react'
import { Database, Download, RotateCcw, Save, ShieldAlert, UserRound } from 'lucide-react'
import { useStore } from '@/lib/store'
import type { AppSettings } from '@/lib/types'
import { formatNumber } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Field,
  Input,
  PageHeader,
  Select,
  Switch,
  useToast,
} from '@/components/ui'

export function SettingsPage() {
  const { state, saveSettings, resetDemo } = useStore()
  const { toast } = useToast()
  const [form, setForm] = useState<AppSettings>(state.settings)
  const [errors, setErrors] = useState<{ name?: string; email?: string; workspaceName?: string }>({})
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    setForm(state.settings)
  }, [state.settings])

  function updateWorkspace<K extends keyof AppSettings['workspace']>(key: K, value: AppSettings['workspace'][K]) {
    setForm((current) => ({ ...current, workspace: { ...current.workspace, [key]: value } }))
  }

  function updateProfile<K extends keyof AppSettings['profile']>(key: K, value: AppSettings['profile'][K]) {
    setForm((current) => ({ ...current, profile: { ...current.profile, [key]: value } }))
  }

  function updateNotification<K extends keyof AppSettings['notifications']>(key: K, value: AppSettings['notifications'][K]) {
    setForm((current) => ({ ...current, notifications: { ...current.notifications, [key]: value } }))
  }

  function save() {
    const nextErrors: typeof errors = {}
    if (!form.profile.name.trim()) nextErrors.name = 'Profile name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.profile.email)) nextErrors.email = 'Enter a valid email.'
    if (!form.workspace.workspaceName.trim()) nextErrors.workspaceName = 'Workspace name is required.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSaving(true)
    window.setTimeout(() => {
      saveSettings({
        ...form,
        profile: {
          ...form.profile,
          name: form.profile.name.trim(),
          email: form.profile.email.trim(),
          avatarInitials: form.profile.name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join(''),
        },
        workspace: { ...form.workspace, workspaceName: form.workspace.workspaceName.trim() },
      })
      setSaving(false)
      toast({ title: 'Settings saved', description: 'Workspace preferences were persisted to this browser.' })
    }, 400)
  }

  function exportWorkspace() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'orbitdesk-workspace-export.json'
    anchor.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Workspace exported', description: 'A JSON snapshot of the demo data was downloaded.' })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Workspace settings"
        title="Settings"
        description="Configure the demo workspace, profile, notification preferences and demo data. Everything is stored locally in your browser."
        actions={
          <Button icon={Save} loading={saving} onClick={save}>
            Save changes
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Workspace" description="General configuration for this implementation workspace" />
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Workspace name" error={errors.workspaceName} className="sm:col-span-2">
                <Input
                  value={form.workspace.workspaceName}
                  onChange={(event) => updateWorkspace('workspaceName', event.target.value)}
                />
              </Field>
              <Field label="Timezone">
                <Select value={form.workspace.timezone} onChange={(event) => updateWorkspace('timezone', event.target.value)}>
                  {['Asia/Kolkata (IST)', 'Asia/Dubai (GST)', 'Asia/Singapore (SGT)', 'Europe/London (GMT)', 'America/New_York (EST)'].map((zone) => (
                    <option key={zone} value={zone}>{zone}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Week starts on">
                <Select value={form.workspace.weekStart} onChange={(event) => updateWorkspace('weekStart', event.target.value as 'Monday' | 'Sunday')}>
                  <option value="Monday">Monday</option>
                  <option value="Sunday">Sunday</option>
                </Select>
              </Field>
              <Field label="Default landing page">
                <Select
                  value={form.workspace.defaultLanding}
                  onChange={(event) => updateWorkspace('defaultLanding', event.target.value as AppSettings['workspace']['defaultLanding'])}
                >
                  <option value="overview">Executive overview</option>
                  <option value="clients">Clients & onboarding</option>
                  <option value="customers">Customer intelligence</option>
                  <option value="campaigns">Campaigns</option>
                </Select>
              </Field>
              <Field label="Date format">
                <Select
                  value={form.workspace.dateFormat}
                  onChange={(event) => updateWorkspace('dateFormat', event.target.value as AppSettings['workspace']['dateFormat'])}
                >
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                  <option value="MMM DD, YYYY">MMM DD, YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </Select>
              </Field>
              <div className="sm:col-span-2 border-t border-line pt-3">
                <Switch
                  checked={form.workspace.compactTables}
                  onChange={(value) => updateWorkspace('compactTables', value)}
                  label="Compact table density"
                  description="Reduce row padding in customer and ticket directories on this device."
                />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Profile" description="The implementation lead shown across the workspace" />
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.name}>
                <Input value={form.profile.name} onChange={(event) => updateProfile('name', event.target.value)} />
              </Field>
              <Field label="Email" error={errors.email}>
                <Input type="email" value={form.profile.email} onChange={(event) => updateProfile('email', event.target.value)} />
              </Field>
              <Field label="Role" className="sm:col-span-2">
                <Input value={form.profile.role} onChange={(event) => updateProfile('role', event.target.value)} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Notifications" description="Choose which demo alerts appear in your workflow" />
            <div className="divide-y divide-line px-4">
              <Switch
                checked={form.notifications.campaignUpdates}
                onChange={(value) => updateNotification('campaignUpdates', value)}
                label="Campaign updates"
                description="Launch, completion and performance summaries."
              />
              <Switch
                checked={form.notifications.integrationAlerts}
                onChange={(value) => updateNotification('integrationAlerts', value)}
                label="Integration alerts"
                description="Failed syncs, webhook errors and unresolved events."
              />
              <Switch
                checked={form.notifications.supportTickets}
                onChange={(value) => updateNotification('supportTickets', value)}
                label="Support tickets"
                description="New tickets, assignments and critical escalations."
              />
              <Switch
                checked={form.notifications.weeklyDigest}
                onChange={(value) => updateNotification('weeklyDigest', value)}
                label="Weekly client digest"
                description="A Monday summary of onboarding and campaign health."
              />
              <Switch
                checked={form.notifications.productUpdates}
                onChange={(value) => updateNotification('productUpdates', value)}
                label="Product updates"
                description="Occasional ORBITDESK feature announcements."
              />
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Demo workspace" description="Local-only portfolio environment" />
            <div className="space-y-3 p-4">
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-warning-soft/70 px-3 py-2.5">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                <p className="text-[10.5px] leading-relaxed text-amber-800">
                  Fictional retailers, customers and transactions. No real integrations or campaign sends occur. Data persists only in
                  this browser’s localStorage.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Clients', value: state.clients.length },
                  { label: 'Customers', value: state.customers.length },
                  { label: 'Orders', value: state.orders.length },
                  { label: 'Campaigns', value: state.campaigns.length },
                  { label: 'Integrations', value: state.integrations.length },
                  { label: 'Tickets', value: state.tickets.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-md border border-line px-2.5 py-2">
                    <p className="text-[9.5px] uppercase tracking-wide text-faint">{stat.label}</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-ink">{formatNumber(stat.value)}</p>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" icon={Download} className="w-full" onClick={exportWorkspace}>
                Export workspace JSON
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Profile summary" />
            <div className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
                {form.profile.avatarInitials || <UserRound className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-ink">{form.profile.name}</p>
                <p className="truncate text-[10.5px] text-muted">{form.profile.role}</p>
                <p className="truncate text-[10px] text-faint">{form.profile.email}</p>
              </div>
            </div>
            <div className="border-t border-line px-4 py-2.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-muted">Workspace</span>
                <Badge tone="info" dot>Demo</Badge>
              </div>
              <p className="mt-1 text-[11px] font-medium text-ink">{form.workspace.workspaceName}</p>
            </div>
          </Card>

          <Card className="border-red-200">
            <CardHeader title="Danger zone" description="Reset the demo workspace to its seeded state" />
            <div className="p-4">
              <p className="text-[10.5px] leading-relaxed text-muted">
                This clears your onboarding edits, campaigns, tickets and integration changes, then restores the original Northstar
                Fashion, UrbanBite, Pulse Athletics and Aster Home demo data.
              </p>
              <Button variant="danger" size="sm" icon={RotateCcw} className="mt-3 w-full" onClick={() => setResetOpen(true)}>
                Reset demo data
              </Button>
              <p className="mt-2 flex items-center gap-1 text-[9.5px] text-faint">
                <Database className="h-2.5 w-2.5" /> LocalStorage key: orbitdesk.workspace.v4
              </p>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data?"
        description="All onboarding progress, campaigns, tickets, integration retries and settings will be replaced with the original seeded workspace. This cannot be undone."
        confirmLabel="Reset workspace"
        loading={resetting}
        onConfirm={() => {
          setResetting(true)
          window.setTimeout(() => {
            resetDemo()
            setResetting(false)
            setResetOpen(false)
            toast({ title: 'Demo workspace reset', description: 'Seeded clients, customers, campaigns and tickets were restored.', tone: 'info' })
          }, 600)
        }}
      />
    </div>
  )
}
