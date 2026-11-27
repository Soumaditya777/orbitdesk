import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  LifeBuoy,
  MessageSquare,
  Plus,
  Search,
  Send,
  Tag,
  UserRound,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { KB_ARTICLES_SEED } from '@/lib/seed'
import type { KbArticle, TicketPriority, TicketStatus } from '@/lib/types'
import { cn, formatDate, formatDateTime, relativeTime } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
  useToast,
} from '@/components/ui'

const ASSIGNEES = ['Aarav Mehta', 'Nisha Rao', 'Vikram Shah', 'Unassigned']
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical']

function TicketDetailDialog({ ticketId, onClose }: { ticketId: string | null; onClose: () => void }) {
  const { state, updateTicket, addTicketNote } = useStore()
  const { toast } = useToast()
  const [note, setNote] = useState('')
  const [internal, setInternal] = useState(true)
  const [tab, setTab] = useState<'conversation' | 'history'>('conversation')
  const ticket = state.tickets.find((item) => item.id === ticketId)
  const client = state.clients.find((item) => item.id === ticket?.clientId)
  if (!ticket) return null

  function changeStatus(status: TicketStatus) {
    updateTicket(ticket!.id, { status }, `Status changed to ${status}`)
    toast({ title: `Ticket marked ${status}`, description: `${ticket!.id} updated in the demo workspace.` })
  }

  function submitNote() {
    if (!note.trim()) {
      toast({ title: 'Note is empty', description: 'Add a note before sending.', tone: 'error' })
      return
    }
    addTicketNote(ticket!.id, note.trim(), internal)
    setNote('')
    toast({ title: internal ? 'Internal note saved' : 'Customer reply saved', description: 'Ticket history was updated.' })
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent size="xl" className="p-0">
        <div className="border-b border-line px-5 pb-3 pt-5">
          <DialogHeader
            title={
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-medium text-faint">{ticket.id}</span>
                {ticket.subject}
              </span>
            }
            description={`${client?.name} · opened by ${ticket.requester} · ${formatDateTime(ticket.createdAt)}`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <Badge tone={ticket.priority === 'Critical' ? 'danger' : ticket.priority === 'High' ? 'warning' : ticket.priority === 'Medium' ? 'info' : 'neutral'}>
              {ticket.priority} priority
            </Badge>
            {ticket.tags.map((tag) => (
              <span key={tag} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9.5px] text-slate-500">#{tag}</span>
            ))}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Select
                value={ticket.status}
                onChange={(event) => changeStatus(event.target.value as TicketStatus)}
                className="h-8 w-32 text-[11px]"
              >
                {(['Open', 'In Progress', 'Resolved'] as TicketStatus[]).map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
              <Select
                value={ticket.priority}
                onChange={(event) => {
                  const priority = event.target.value as TicketPriority
                  updateTicket(ticket.id, { priority }, `Priority changed to ${priority}`)
                  toast({ title: 'Priority updated', description: `${ticket.id} is now ${priority}.` })
                }}
                className="h-8 w-28 text-[11px]"
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </Select>
              <Select
                value={ticket.assignee}
                onChange={(event) => {
                  const assignee = event.target.value
                  updateTicket(ticket.id, { assignee }, `Assigned to ${assignee}`)
                  toast({ title: 'Ticket assigned', description: `${ticket.id} assigned to ${assignee}.` })
                }}
                className="h-8 w-36 text-[11px]"
              >
                {ASSIGNEES.map((assignee) => (
                  <option key={assignee} value={assignee}>{assignee}</option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        <div className="max-h-[62vh] overflow-y-auto">
          <div className="grid gap-0 lg:grid-cols-[1fr_280px]">
            <div className="p-5">
              <div className="rounded-lg border border-line bg-slate-50/60 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Issue description</p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{ticket.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <TabBar
                  tabs={[
                    { value: 'conversation', label: 'Conversation', count: ticket.notes.length },
                    { value: 'history', label: 'History', count: ticket.history.length },
                  ]}
                  value={tab}
                  onChange={setTab}
                />
                {ticket.resolvedAt ? (
                  <span className="text-[10px] text-success">Resolved {formatDate(ticket.resolvedAt, 'day')}</span>
                ) : null}
              </div>

              {tab === 'conversation' ? (
                <div className="mt-3 space-y-2.5">
                  {ticket.notes.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[11px] text-muted">
                      No notes yet. Add an internal note or a customer reply below.
                    </p>
                  ) : (
                    ticket.notes.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          'rounded-lg border p-3',
                          item.internal ? 'border-amber-200 bg-warning-soft/50' : 'border-line bg-white',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                            <UserRound className="h-3 w-3 text-muted" /> {item.author}
                            {item.internal ? <Badge tone="warning">Internal</Badge> : <Badge tone="info">Customer-visible</Badge>}
                          </p>
                          <span className="text-[9.5px] text-faint">{formatDateTime(item.at)}</span>
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-soft">{item.body}</p>
                      </div>
                    ))
                  )}

                  <div className="rounded-lg border border-line p-3">
                    <p className="mb-2 text-[11px] font-semibold text-ink">Add a note</p>
                    <Textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder={internal ? 'Share findings with the implementation team…' : 'Draft a customer-facing reply…'}
                      className="min-h-20"
                    />
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <Checkbox checked={internal} onChange={setInternal} label="Internal note (not shared with the client)" />
                      <Button size="sm" icon={Send} onClick={submitNote}>Add note</Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-0">
                  {ticket.history
                    .slice()
                    .reverse()
                    .map((event, index) => (
                      <div key={event.id} className="flex gap-2.5">
                        <div className="flex flex-col items-center">
                          <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-line bg-slate-50 text-[8px] font-semibold text-slate-500">
                            {ticket.history.length - index}
                          </span>
                          {index < ticket.history.length - 1 ? <span className="my-0.5 h-5 w-px bg-line" /> : null}
                        </div>
                        <div className="pb-2">
                          <p className="text-[11.5px] font-medium text-ink">{event.label}</p>
                          <p className="text-[10px] text-muted">{event.actor} · {formatDateTime(event.at)}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="border-t border-line p-5 lg:border-l lg:border-t-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Ticket details</p>
              <div className="mt-2 space-y-2.5 text-[11px]">
                <div><p className="text-faint">Client</p><p className="font-medium text-ink">{client?.name}</p></div>
                <div><p className="text-faint">Requester</p><p className="font-medium text-ink">{ticket.requester}</p></div>
                <div><p className="text-faint">Assignee</p><p className="font-medium text-ink">{ticket.assignee}</p></div>
                <div><p className="text-faint">Created</p><p className="font-medium text-ink">{formatDateTime(ticket.createdAt)}</p></div>
                <div><p className="text-faint">Last updated</p><p className="font-medium text-ink">{relativeTime(ticket.updatedAt)}</p></div>
                <div><p className="text-faint">Resolution</p><p className="font-medium text-ink">{ticket.resolvedAt ? formatDateTime(ticket.resolvedAt) : 'Open'}</p></div>
              </div>
              <div className="mt-4 space-y-2">
                {ticket.status !== 'Resolved' ? (
                  <Button
                    className="w-full"
                    size="sm"
                    icon={CheckCircle2}
                    onClick={() => changeStatus('Resolved')}
                  >
                    Mark resolved
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    size="sm"
                    variant="outline"
                    onClick={() => changeStatus('In Progress')}
                  >
                    Reopen ticket
                  </Button>
                )}
                {ticket.status === 'Open' ? (
                  <Button className="w-full" size="sm" variant="outline" onClick={() => changeStatus('In Progress')}>
                    Start working
                  </Button>
                ) : null}
              </div>
              <p className="mt-3 text-[9.5px] leading-relaxed text-faint">
                Demo support desk. All tickets, notes and customers are fictional and stored locally.
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CreateTicketDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, createTicket } = useStore()
  const { toast } = useToast()
  const [clientId, setClientId] = useState(state.clients[0]?.id ?? '')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TicketPriority>('Medium')
  const [assignee, setAssignee] = useState('Unassigned')
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({})
  const [saving, setSaving] = useState(false)
  const client = state.clients.find((item) => item.id === clientId)

  function submit() {
    const nextErrors: { subject?: string; description?: string } = {}
    if (!subject.trim()) nextErrors.subject = 'Add a short subject.'
    if (description.trim().length < 15) nextErrors.description = 'Describe the issue in at least 15 characters.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSaving(true)
    window.setTimeout(() => {
      const created = createTicket({
        clientId,
        subject: subject.trim(),
        description: description.trim(),
        priority,
        assignee,
        requester: client ? `${client.contactName} · ${client.name}` : 'Client contact',
      })
      setSaving(false)
      onOpenChange(false)
      setSubject('')
      setDescription('')
      setPriority('Medium')
      setAssignee('Unassigned')
      toast({ title: 'Ticket created', description: `${created.id} is open and assigned to ${created.assignee}.` })
    }, 400)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Create support ticket" description="Log a client issue with priority and ownership. The requester is pulled from the client profile." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client">
            <Select value={clientId} onChange={(event) => setClientId(event.target.value)}>
              {state.clients.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={priority} onChange={(event) => setPriority(event.target.value as TicketPriority)}>
              {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Subject" error={errors.subject} className="sm:col-span-2">
            <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="e.g. POS orders missing from evening sync" />
          </Field>
          <Field label="Description" error={errors.description} className="sm:col-span-2">
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What happened, what was expected, and any affected stores or audiences…" className="min-h-24" />
          </Field>
          <Field label="Assignee">
            <Select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
              {ASSIGNEES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <div className="flex items-end">
            <p className="text-[10.5px] leading-relaxed text-faint">
              Requester: {client ? `${client.contactName} · ${client.contactEmail}` : 'Select a client'}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} loading={saving}>Create ticket</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ArticleDialog({ article, onClose }: { article: KbArticle | null; onClose: () => void }) {
  if (!article) return null
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent size="lg">
        <DialogHeader
          title={article.title}
          description={`${article.category} · ${article.readMinutes} min read · updated ${formatDate(article.updatedAt, 'day')}`}
        />
        <div className="space-y-4">
          {article.sections.map((section) => (
            <div key={section.heading}>
              <h4 className="text-[12px] font-semibold text-ink">{section.heading}</h4>
              <div className="mt-1 space-y-1.5">
                {section.body.split('\n\n').map((paragraph) => (
                  <p key={paragraph} className="whitespace-pre-line text-[11.5px] leading-relaxed text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {article.tags.map((tag) => (
            <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-[9.5px] text-slate-500">#{tag}</span>
          ))}
        </div>
        <p className="mt-4 rounded-lg border border-dashed border-line-strong bg-slate-50/70 px-3 py-2 text-[10px] text-muted">
          Internal demo knowledge base. Guidance is illustrative and should be adapted to the client’s actual API contract and security policy.
        </p>
      </DialogContent>
    </Dialog>
  )
}

export function SupportPage() {
  const { state, selectedClientId } = useStore()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const compact = state.settings.workspace.compactTables
  const view = params.get('view') === 'kb' ? 'kb' : 'tickets'
  const [status, setStatus] = useState<'All' | TicketStatus>('All')
  const [priority, setPriority] = useState<'All' | TicketPriority>('All')
  const [query, setQuery] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null)
  const [article, setArticle] = useState<KbArticle | null>(null)
  const [kbQuery, setKbQuery] = useState('')
  const [kbCategory, setKbCategory] = useState<'All' | KbArticle['category']>('All')

  const scopedTickets = state.tickets.filter(
    (ticket) => selectedClientId === 'all' || ticket.clientId === selectedClientId,
  )
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return scopedTickets
      .filter((ticket) => {
        const matchesStatus = status === 'All' || ticket.status === status
        const matchesPriority = priority === 'All' || ticket.priority === priority
        const matchesQuery =
          !search ||
          [ticket.subject, ticket.description, ticket.requester, ticket.id, ticket.tags.join(' ')]
            .join(' ')
            .toLowerCase()
            .includes(search)
        return matchesStatus && matchesPriority && matchesQuery
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }, [scopedTickets, status, priority, query])

  const counts: Record<'All' | TicketStatus, number> = {
    All: scopedTickets.length,
    Open: scopedTickets.filter((ticket) => ticket.status === 'Open').length,
    'In Progress': scopedTickets.filter((ticket) => ticket.status === 'In Progress').length,
    Resolved: scopedTickets.filter((ticket) => ticket.status === 'Resolved').length,
  }
  const critical = scopedTickets.filter((ticket) => ticket.priority === 'Critical' && ticket.status !== 'Resolved').length
  const resolvedTickets = scopedTickets.filter((ticket) => ticket.resolvedAt)
  const avgResolution = resolvedTickets.length
    ? resolvedTickets.reduce(
        (sum, ticket) => sum + (new Date(ticket.resolvedAt!).getTime() - new Date(ticket.createdAt).getTime()),
        0,
      ) /
      resolvedTickets.length /
      86_400_000
    : 0

  const kbFiltered = useMemo(() => {
    const search = kbQuery.trim().toLowerCase()
    return KB_ARTICLES_SEED.filter((item) => {
      const matchesCategory = kbCategory === 'All' || item.category === kbCategory
      const haystack = [item.title, item.excerpt, item.category, item.tags.join(' '), item.sections.map((section) => section.body).join(' ')]
        .join(' ')
        .toLowerCase()
      return matchesCategory && (!search || haystack.includes(search))
    })
  }, [kbQuery, kbCategory])

  function setView(next: 'tickets' | 'kb') {
    const nextParams = new URLSearchParams(params)
    if (next === 'kb') nextParams.set('view', 'kb')
    else nextParams.delete('view')
    setParams(nextParams, { replace: true })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        eyebrow="Customer success"
        title={view === 'tickets' ? 'Support desk' : 'Knowledge base'}
        description={
          view === 'tickets'
            ? 'Track client issues from intake to resolution with priorities, ownership, internal notes and a full audit history.'
            : 'Practical implementation, API and data troubleshooting guides used by the customer success team.'
        }
        actions={
          view === 'tickets' ? (
            <Button icon={Plus} onClick={() => setCreateOpen(true)}>New ticket</Button>
          ) : (
            <Button variant="outline" icon={LifeBuoy} onClick={() => setView('tickets')}>Back to tickets</Button>
          )
        }
      />

      <TabBar
        tabs={[
          { value: 'tickets', label: 'Tickets', count: scopedTickets.length },
          { value: 'kb', label: 'Knowledge base', count: KB_ARTICLES_SEED.length },
        ]}
        value={view}
        onChange={(next) => setView(next)}
      />

      {view === 'tickets' ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'Open', value: String(counts.Open), hint: 'Awaiting first response', icon: AlertCircle },
              { label: 'In progress', value: String(counts['In Progress']), hint: 'Being investigated', icon: Clock },
              { label: 'Critical', value: String(critical), hint: 'Unresolved high urgency', icon: LifeBuoy },
              { label: 'Avg resolution', value: avgResolution ? `${avgResolution.toFixed(1)}d` : '—', hint: 'Across resolved tickets', icon: CheckCircle2 },
            ].map((stat) => (
              <Card key={stat.label} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">{stat.label}</p>
                  <stat.icon className={cn('h-3.5 w-3.5', stat.label === 'Critical' && critical > 0 ? 'text-danger' : 'text-faint')} />
                </div>
                <p className={cn('mt-1.5 text-[21px] font-semibold tracking-[-0.02em] tabular-nums', stat.label === 'Critical' && critical > 0 ? 'text-danger' : 'text-ink')}>{stat.value}</p>
                <p className="mt-0.5 text-[10.5px] text-faint">{stat.hint}</p>
              </Card>
            ))}
          </div>

          <Card>
            <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
              <TabBar
                tabs={(Object.keys(counts) as Array<'All' | TicketStatus>).map((key) => ({ value: key, label: key, count: counts[key] }))}
                value={status}
                onChange={setStatus}
              />
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                  <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tickets…" className="pl-8 sm:w-56" />
                </div>
                <Select value={priority} onChange={(event) => setPriority(event.target.value as 'All' | TicketPriority)} className="sm:w-36">
                  <option value="All">All priorities</option>
                  {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </div>
            </div>
            {filtered.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No tickets match this view"
                description="Try another status or priority, or open a new support ticket for a client issue."
                action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>New ticket</Button>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className={cn("w-full min-w-[820px] text-left", compact && "[&_td]:py-1.5")}>
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase tracking-[0.06em] text-faint">
                      <th className="px-4 py-2.5 font-medium">Ticket</th>
                      <th className="px-3 py-2.5 font-medium">Client</th>
                      <th className="px-3 py-2.5 font-medium">Priority</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Assignee</th>
                      <th className="px-3 py-2.5 font-medium">Updated</th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((ticket) => {
                      const client = state.clients.find((item) => item.id === ticket.clientId)
                      return (
                        <tr key={ticket.id} className="cursor-pointer transition-colors hover:bg-slate-50/70" onClick={() => setActiveTicketId(ticket.id)}>
                          <td className="px-4 py-2.5">
                            <p className="max-w-[320px] truncate text-[12px] font-medium text-ink">{ticket.subject}</p>
                            <p className="mt-0.5 flex items-center gap-2 text-[10px] text-muted">
                              <span className="font-mono">{ticket.id}</span>
                              <span className="flex items-center gap-1"><MessageSquare className="h-2.5 w-2.5" /> {ticket.notes.length}</span>
                              {ticket.tags.slice(0, 2).map((tag) => <span key={tag}>#{tag}</span>)}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-ink-soft">{client?.name}</td>
                          <td className="px-3 py-2.5">
                            <Badge tone={ticket.priority === 'Critical' ? 'danger' : ticket.priority === 'High' ? 'warning' : ticket.priority === 'Medium' ? 'info' : 'neutral'}>
                              {ticket.priority}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5"><StatusBadge status={ticket.status} /></td>
                          <td className="px-3 py-2.5 text-[11px] text-ink-soft">{ticket.assignee}</td>
                          <td className="px-3 py-2.5 text-[10.5px] text-muted">{relativeTime(ticket.updatedAt)}</td>
                          <td className="px-4 py-2.5 text-right"><ArrowRight className="ml-auto h-3.5 w-3.5 text-faint" /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabBar
              tabs={[
                { value: 'All', label: 'All guides' },
                { value: 'API & Webhooks', label: 'API & webhooks' },
                { value: 'Onboarding', label: 'Onboarding' },
                { value: 'Data & Segments', label: 'Data & segments' },
                { value: 'Campaigns', label: 'Campaigns' },
              ]}
              value={kbCategory}
              onChange={(value) => setKbCategory(value as typeof kbCategory)}
            />
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <Input value={kbQuery} onChange={(event) => setKbQuery(event.target.value)} placeholder="Search troubleshooting guides…" className="pl-8" />
            </div>
          </div>

          {kbFiltered.length === 0 ? (
            <Card>
              <EmptyState icon={BookOpen} title="No guides found" description="Try a different search term or category. Guides cover API errors, onboarding and campaign QA." />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {kbFiltered.map((item) => (
                <Card key={item.id} className="flex flex-col p-4 transition-shadow hover:shadow-lift">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={item.category === 'API & Webhooks' ? 'info' : item.category === 'Onboarding' ? 'violet' : item.category === 'Campaigns' ? 'warning' : 'success'}>
                      {item.category}
                    </Badge>
                    <span className="flex items-center gap-1 text-[9.5px] text-faint"><Clock className="h-2.5 w-2.5" /> {item.readMinutes} min</span>
                  </div>
                  <h3 className="mt-2.5 text-[13px] font-semibold leading-snug text-ink">{item.title}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.excerpt}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-500">#{tag}</span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-line pt-2.5">
                    <span className="text-[9.5px] text-faint">Updated {formatDate(item.updatedAt, 'short')}</span>
                    <Button variant="ghost" size="sm" onClick={() => setArticle(item)}>
                      Read guide <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Card>
            <CardHeader title="Need more help?" description="Internal escalation and demo support guidance" />
            <div className="grid gap-4 p-4 sm:grid-cols-3">
              {[
                { icon: AlertCircle, title: 'Raise a ticket', body: 'Log a client issue with priority and an owner. Critical issues are reviewed within 30 minutes in the demo runbook.', action: () => { setView('tickets'); setCreateOpen(true) }, label: 'Open ticket' },
                { icon: FileText, title: 'API error reference', body: 'Review HTTP 401, 422, 429 and 500 explanations with request and response examples in Integration monitoring.', action: () => { navigate('/integrations') }, label: 'Open monitoring' },
                { icon: Tag, title: 'Onboarding playbook', body: 'Use the POS go-live checklist and backfill guide before marking data integration complete.', action: () => setKbCategory('Onboarding'), label: 'View onboarding guides' },
              ].map((item) => (
                <div key={item.title} className="rounded-lg border border-line p-3">
                  <item.icon className="h-4 w-4 text-brand" />
                  <p className="mt-2 text-[11.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.body}</p>
                  <Button variant="ghost" size="sm" className="mt-2 px-0" onClick={item.action}>
                    {item.label} <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      <CreateTicketDialog open={createOpen} onOpenChange={setCreateOpen} />
      <TicketDetailDialog ticketId={activeTicketId} onClose={() => setActiveTicketId(null)} />
      <ArticleDialog article={article} onClose={() => setArticle(null)} />
    </div>
  )
}
