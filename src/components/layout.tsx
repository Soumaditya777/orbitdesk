import { Suspense, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Menu,
  PlugZap,
  Search,
  Settings,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { cn, relativeTime } from '@/lib/utils'
import { Avatar } from '@/components/ui'

const NAV_SECTIONS: Array<{ label: string; items: Array<{ to: string; label: string; icon: LucideIcon; end?: boolean }> }> = [
  {
    label: 'Workspace',
    items: [
      { to: '/overview', label: 'Executive overview', icon: LayoutDashboard },
      { to: '/clients', label: 'Clients & onboarding', icon: Building2 },
      { to: '/customers', label: 'Customer intelligence', icon: Users },
      { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/integrations', label: 'Integration monitoring', icon: PlugZap },
      { to: '/support', label: 'Success & support', icon: LifeBuoy },
      { to: '/support?view=kb', label: 'Knowledge base', icon: BookOpen },
    ],
  },
]

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-brand/15">
        <span className="h-2 w-2 rounded-full bg-blue-400" />
        <span className="absolute h-5.5 w-5.5 rounded-full border border-blue-400/60" style={{ transform: 'rotate(-24deg) scaleY(0.52)' }} />
        <span className="absolute right-1 top-1 h-1 w-1 rounded-full bg-blue-200" />
      </div>
      <div>
        <p className="text-[13.5px] font-bold tracking-[0.02em] text-white">ORBITDESK</p>
        <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-slate-500">Retail CRM Ops</p>
      </div>
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  const openTickets = state.tickets.filter((ticket) => ticket.status !== 'Resolved').length
  const integrationAlerts = state.integrations.filter((integration) => integration.status !== 'connected').length

  return (
    <div className="flex h-full flex-col bg-navy">
      <div className="flex h-16 items-center justify-between px-4">
        <Logo />
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 scrollbar-thin">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const badge =
                  item.label === 'Integration monitoring'
                    ? integrationAlerts
                    : item.label === 'Success & support'
                      ? openTickets
                      : 0
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12.5px] font-medium transition-colors',
                        isActive
                          ? 'bg-white/[0.07] text-white'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r bg-blue-400" /> : null}
                        <item.icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300')} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {badge > 0 ? (
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold',
                              item.label === 'Integration monitoring'
                                ? 'bg-amber-400/15 text-amber-300'
                                : 'bg-blue-400/15 text-blue-300',
                            )}
                          >
                            {badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-navy-line px-3 py-3">
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2">
          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">Demo workspace</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
              Fictional data · stored locally in your browser
            </p>
          </div>
        </div>
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] transition-colors',
              isActive ? 'bg-white/[0.06] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
            )
          }
        >
          <Settings className="h-3.5 w-3.5" />
          Settings
        </NavLink>
        <div className="mt-2 flex items-center gap-2 rounded-lg px-2 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/20 text-[10px] font-semibold text-blue-200">
            {state.settings.profile.avatarInitials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-medium text-slate-200">{state.settings.profile.name}</p>
            <p className="truncate text-[10px] text-slate-500">{state.settings.profile.role}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AppShell() {
  const { state, selectedClientId, setSelectedClientId } = useStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    setMobileOpen(false)
    setNotificationsOpen(false)
    window.scrollTo({ top: 0 })
  }, [location.pathname, location.search])

  const alerts = useMemo(
    () =>
      state.activity
        .filter((entry) => entry.type === 'integration' || entry.type === 'support' || entry.type === 'campaign')
        .slice(0, 4),
    [state.activity],
  )

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[264px] shadow-pop animate-slide-up">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
          <div className="flex h-15 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-muted hover:bg-slate-100 hover:text-ink lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Demo workspace
              </span>
            </div>

            <div className="relative ml-auto hidden w-64 md:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && search.trim()) {
                    navigate(`/customers?q=${encodeURIComponent(search.trim())}`)
                    setSearch('')
                  }
                }}
                placeholder="Search customers…"
                className="h-8.5 w-full rounded-lg border border-line bg-slate-50/70 pl-8 pr-3 text-xs text-ink placeholder:text-faint focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/10"
                aria-label="Search customers"
              />
            </div>

            <div className="relative ml-auto md:ml-0">
              <select
                value={selectedClientId}
                onChange={(event) => setSelectedClientId(event.target.value)}
                aria-label="Workspace client"
                className="h-8.5 max-w-[180px] appearance-none rounded-lg border border-line bg-white pl-3 pr-8 text-xs font-medium text-ink hover:border-slate-300 focus:border-brand focus:outline-none sm:max-w-[220px]"
              >
                <option value="all">All clients</option>
                {state.clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            </div>

            <div className="relative">
              <button
                onClick={() => setNotificationsOpen((value) => !value)}
                className="relative rounded-md p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-ink"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 ? (
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-brand ring-2 ring-white" />
                ) : null}
              </button>
              {notificationsOpen ? (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotificationsOpen(false)} />
                  <div className="absolute right-0 top-10 z-50 w-80 rounded-xl border border-line bg-white p-2 shadow-pop animate-scale-in">
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <p className="text-xs font-semibold text-ink">Recent activity</p>
                      <span className="text-[10px] text-faint">Demo data</span>
                    </div>
                    <div className="divide-y divide-line">
                      {alerts.map((entry) => (
                        <button
                          key={entry.id}
                          onClick={() => {
                            setNotificationsOpen(false)
                            navigate(
                              entry.type === 'support'
                                ? '/support'
                                : entry.type === 'campaign'
                                  ? '/campaigns'
                                  : '/integrations',
                            )
                          }}
                          className="w-full rounded-md px-2 py-2.5 text-left transition-colors hover:bg-slate-50"
                        >
                          <p className="line-clamp-1 text-[11.5px] font-medium text-ink">{entry.title}</p>
                          <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted">{entry.description}</p>
                          <p className="mt-1 text-[9.5px] text-faint">{relativeTime(entry.at)}</p>
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        setNotificationsOpen(false)
                        navigate('/overview')
                      }}
                      className="mt-1 w-full rounded-md py-2 text-[11px] font-medium text-brand hover:bg-brand-soft"
                    >
                      View activity on overview
                    </button>
                  </div>
                </>
              ) : null}
            </div>

            <button
              onClick={() => navigate('/support?view=kb')}
              className="hidden rounded-md p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-ink sm:block"
              aria-label="Help centre"
              title="Help centre"
            >
              <CircleHelp className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 border-l border-line pl-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[10px] font-semibold text-white">
                {state.settings.profile.avatarInitials}
              </div>
              <div className="hidden xl:block">
                <p className="text-[11px] font-medium leading-tight text-ink">{state.settings.profile.name}</p>
                <p className="text-[9.5px] leading-tight text-muted">{state.settings.profile.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                  Loading workspace…
                </div>
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        <footer className="mx-auto max-w-[1440px] px-4 pb-6 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-2 border-t border-line pt-4 text-[10px] text-faint sm:flex-row sm:items-center">
            <p>ORBITDESK is an independent portfolio demo. Not affiliated with or endorsed by Xeno.</p>
            <p>All brands, customers and campaigns are fictional · Local demo data</p>
          </div>
        </footer>
      </div>
    </div>
  )
}

export function SettingsShortcut() {
  return <Avatar initials="AM" size="xs" />
}
