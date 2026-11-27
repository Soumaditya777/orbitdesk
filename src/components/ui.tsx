import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Copy,
  Info,
  Loader2,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SEGMENT_META } from '@/lib/segments'
import type { Segment } from '@/lib/types'

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'subtle'
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white shadow-sm hover:bg-brand-strong active:bg-brand-strong disabled:bg-blue-300',
  secondary:
    'bg-navy text-white shadow-sm hover:bg-navy-soft disabled:bg-slate-400',
  outline:
    'border border-line-strong bg-white text-ink hover:bg-slate-50 hover:border-slate-300 disabled:text-slate-400',
  ghost: 'text-ink-soft hover:bg-slate-100 hover:text-ink disabled:text-slate-300',
  danger: 'bg-danger text-white hover:bg-red-700 disabled:bg-red-300',
  subtle: 'bg-brand-soft text-brand hover:bg-blue-100 disabled:text-blue-300',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-[13px] gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  icon: 'h-8.5 w-8.5 rounded-lg justify-center',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: LucideIcon
}) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:pointer-events-none',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-line bg-white shadow-card', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5', className)}>
      <div className="min-w-0">
        <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
        {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'violet'

const toneStyles: Record<Tone, string> = {
  success: 'bg-success-soft text-success border-emerald-200/70',
  warning: 'bg-warning-soft text-warning border-amber-200/70',
  danger: 'bg-danger-soft text-danger border-red-200/70',
  info: 'bg-brand-soft text-brand border-blue-200/70',
  neutral: 'bg-slate-50 text-slate-600 border-slate-200',
  violet: 'bg-violet-soft text-violet border-violet-200',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
  dot = false,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-4',
        toneStyles[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  )
}

export function statusToneFor(status: string): Tone {
  switch (status) {
    case 'Live':
    case 'Completed':
    case 'Resolved':
    case 'connected':
      return 'success'
    case 'Onboarding':
    case 'Scheduled':
    case 'warning':
    case 'In Progress':
    case 'High':
      return 'warning'
    case 'Active':
    case 'Open':
    case 'Medium':
      return 'info'
    case 'failed':
    case 'Critical':
      return 'danger'
    case 'Paused':
      return 'neutral'
    default:
      return 'neutral'
  }
}

export function StatusBadge({ status, dot = true }: { status: string; dot?: boolean }) {
  const label =
    status === 'connected' ? 'Connected' : status === 'warning' ? 'Warning' : status === 'failed' ? 'Failed' : status
  return (
    <Badge tone={statusToneFor(status)} dot={dot}>
      {label}
    </Badge>
  )
}

export function SegmentBadge({ segment, className }: { segment: Segment; className?: string }) {
  const meta = SEGMENT_META[segment]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-4',
        meta.soft,
        meta.text,
        meta.border,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {segment}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */

const fieldBase =
  'w-full rounded-lg border border-line-strong bg-white px-3 text-[13px] text-ink shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition-colors placeholder:text-faint hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/10 disabled:bg-slate-50 disabled:text-slate-400'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, 'h-9.5', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, 'min-h-20 py-2 leading-relaxed', className)} {...props} />
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(fieldBase, 'h-9.5 appearance-none pr-8', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
    </div>
  )
}

export function Label({ children, className, htmlFor }: { children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('mb-1.5 block text-xs font-medium text-ink-soft', className)}>
      {children}
    </label>
  )
}

export function Field({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
      {error ? (
        <p className="mt-1 text-[11px] font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-faint">{hint}</p>
      ) : null}
    </div>
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  disabled?: boolean
}) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-2.5', disabled && 'cursor-not-allowed opacity-60')}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-all',
          checked ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white group-hover:border-brand',
        )}
      >
        {checked ? (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 6.5 4.5 9 10 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </button>
      <span className="text-[13px] leading-5 text-ink-soft">{label}</span>
    </label>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <p className="text-[13px] font-medium text-ink">{label}</p>
        {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-5.5 w-10 shrink-0 rounded-full transition-colors',
          checked ? 'bg-brand' : 'bg-slate-200',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

export function Progress({
  value,
  tone = 'brand',
  className,
  size = 'md',
}: {
  value: number
  tone?: 'brand' | 'success' | 'warning' | 'danger'
  className?: string
  size?: 'sm' | 'md'
}) {
  const colors = {
    brand: 'bg-brand',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  }
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-slate-100', size === 'sm' ? 'h-1' : 'h-1.5', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', colors[tone])}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dialog                                                              */
/* ------------------------------------------------------------------ */

export function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </DialogPrimitive.Root>
  )
}

export function DialogContent({
  children,
  className,
  size = 'md',
}: {
  children: ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  const widths = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-pop outline-none data-[state=open]:animate-scale-in sm:p-6',
          widths[size],
          className,
        )}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 text-muted transition-colors hover:bg-slate-100 hover:text-ink">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({
  title,
  description,
}: {
  title: ReactNode
  description?: ReactNode
}) {
  return (
    <div className="mb-5 pr-8">
      <DialogPrimitive.Title className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
        {title}
      </DialogPrimitive.Title>
      {description ? (
        <DialogPrimitive.Description className="mt-1 text-[13px] leading-relaxed text-muted">
          {description}
        </DialogPrimitive.Description>
      ) : null}
    </div>
  )
}

export function DialogFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}>{children}</div>
  )
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
  loading,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  loading?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader title={title} description={description} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/* Tabs                                                               */
/* ------------------------------------------------------------------ */

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  variant = 'segmented',
  className,
}: {
  tabs: Array<{ value: T; label: string; count?: number }>
  value: T
  onChange: (value: T) => void
  variant?: 'segmented' | 'underline'
  className?: string
}) {
  if (variant === 'underline') {
    return (
      <div className={cn('flex gap-5 overflow-x-auto border-b border-line hide-scrollbar', className)}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-[13px] font-medium transition-colors',
              value === tab.value
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:border-slate-300 hover:text-ink',
            )}
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                  value === tab.value ? 'bg-brand-soft text-brand' : 'bg-slate-100 text-slate-500',
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className={cn('inline-flex rounded-lg border border-line bg-slate-50/80 p-0.5', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all',
            value === tab.value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
          )}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="text-[10px] text-faint">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Avatar / Page header / Empty                                        */
/* ------------------------------------------------------------------ */

export function Avatar({
  initials,
  color = '#1d4ed8',
  size = 'md',
  className,
}: {
  initials: string
  color?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}) {
  const sizes = {
    xs: 'h-6 w-6 text-[9px]',
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-9.5 w-9.5 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-16 w-16 text-lg',
  }
  return (
    <div
      className={cn('flex shrink-0 items-center justify-center rounded-lg font-semibold text-white', sizes[size], className)}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">{eyebrow}</p>
        ) : null}
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[25px]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-slate-50">
        <Icon className="h-5 w-5 text-muted" />
      </div>
      <p className="text-[13.5px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* KPI                                                                 */
/* ------------------------------------------------------------------ */

export function KpiCard({
  label,
  value,
  delta,
  deltaSuffix,
  caption,
  icon: Icon,
  positiveIsGood = true,
  spark,
}: {
  label: string
  value: string
  delta?: number
  deltaSuffix?: string
  caption?: string
  icon?: LucideIcon
  positiveIsGood?: boolean
  spark?: ReactNode
}) {
  const good = delta === undefined ? true : positiveIsGood ? delta >= 0 : delta <= 0
  return (
    <Card className="relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
        {Icon ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-50 text-slate-500">
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>
      <p className="mt-2.5 text-[24px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">{value}</p>
      <div className="mt-2 flex items-center gap-2">
        {delta !== undefined ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold',
              good ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
            )}
          >
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}
            {deltaSuffix === 'pts' ? ' pts' : '%'}
          </span>
        ) : null}
        <span className="truncate text-[11px] text-faint">{caption ?? 'vs previous period'}</span>
      </div>
      {spark ? <div className="mt-2 h-8">{spark}</div> : null}
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

type ToastTone = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: string
  title: string
  description?: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toastIcons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
}

const toastStyles = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-brand',
  warning: 'text-warning',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (input: { title: string; description?: string; tone?: ToastTone }) => {
      const item: ToastItem = {
        id: Math.random().toString(36).slice(2),
        title: input.title,
        description: input.description,
        tone: input.tone ?? 'success',
      }
      setItems((current) => [...current.slice(-2), item])
      const timer = setTimeout(() => dismiss(item.id), 4200)
      timers.current.push(timer)
    },
    [dismiss],
  )

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout)
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {items.map((item) => {
          const Icon = toastIcons[item.tone]
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-line bg-white p-3.5 shadow-lift animate-toast-in"
            >
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', toastStyles[item.tone])} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold leading-tight text-ink">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                onClick={() => dismiss(item.id)}
                className="rounded p-0.5 text-faint transition-colors hover:bg-slate-100 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const { toast } = useToast()
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => toast({ title: 'Copied to clipboard', description: value }),
          () => toast({ title: 'Copy failed', description: 'Your browser blocked clipboard access.', tone: 'error' }),
        )
      }}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink"
      title={`Copy ${value}`}
    >
      <Copy className="h-3 w-3" />
      {label}
    </button>
  )
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-right text-xs font-medium text-ink">{value}</span>
    </div>
  )
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-dashed border-line-strong bg-slate-50/70 px-3 py-2.5">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
      <p className="text-[11px] leading-relaxed text-muted">{children}</p>
    </div>
  )
}
