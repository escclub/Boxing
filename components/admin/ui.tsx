import { ChevronDown, CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const variants = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/85',
  outline: 'border border-input bg-card hover:border-accent hover:bg-muted data-popup-open:border-accent',
  ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground data-popup-open:bg-muted',
  danger: 'bg-[#c9302f] text-white hover:bg-[#b32726]',
} as const

const sizes = {
  large: 'h-12 px-6 text-base',
  normal: 'h-11 px-4 text-sm',
  small: 'h-11 px-3 text-sm lg:h-9',
  icon: 'size-11 lg:size-9',
} as const

/** Buttons of the admin panel, and links that look like them. */
export const adminButton = (variant: keyof typeof variants = 'primary', size: keyof typeof sizes = 'normal') =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    sizes[size],
  )

/** Shared by everything that opens on top of the page. */
export const popupClass =
  'origin-[var(--transform-origin)] rounded-xl border border-input bg-popover p-1.5 text-foreground shadow-[0_16px_48px_rgb(0_0_0/0.55)] outline-none transition-[scale,opacity] duration-100 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none'

export const popupItemClass =
  'flex min-h-11 cursor-default select-none items-center gap-3 rounded-md px-3 py-2 text-sm outline-none data-disabled:opacity-50 data-highlighted:bg-accent/15 lg:min-h-9'

export function PageHeader({
  title,
  text,
  children,
}: {
  title: React.ReactNode
  text?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="break-words font-display text-3xl font-bold uppercase leading-tight tracking-wide sm:text-4xl">
          {title}
        </h1>
        {text && <p className="mt-1.5 max-w-2xl text-muted-foreground">{text}</p>}
      </div>
      {children}
    </header>
  )
}

export function Panel({
  title,
  text,
  children,
  className,
}: {
  title?: React.ReactNode
  text?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-2xl border border-border bg-card', className)}>
      {title && (
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">{title}</h2>
          {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
        </div>
      )}
      {children}
    </section>
  )
}

/** A panel that opens on click. Works before the page's script has loaded. */
export function Disclosure({
  icon: Icon,
  title,
  text,
  danger,
  children,
}: {
  icon?: LucideIcon
  title: React.ReactNode
  text?: React.ReactNode
  danger?: boolean
  children: React.ReactNode
}) {
  return (
    <details className={cn('group rounded-2xl border bg-card', danger ? 'border-destructive/40' : 'border-border')}>
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        {Icon && (
          <Icon className={cn('size-5 shrink-0', danger ? 'text-destructive' : 'text-accent')} aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          {text && <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>}
        </span>
        <ChevronDown
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      <div className="border-t border-border p-5">{children}</div>
    </details>
  )
}

const tagTones = {
  neutral: 'bg-foreground/8 text-muted-foreground',
  info: 'bg-accent/12 text-[#9bdaff]',
  warning: 'bg-amber-300/12 text-amber-200',
  bad: 'bg-destructive/12 text-[#ffa3a5]',
} as const

export function Tag({ tone = 'neutral', children }: { tone?: keyof typeof tagTones; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold',
        tagTones[tone],
      )}
    >
      {children}
    </span>
  )
}

/** What an action did, small enough to sit next to its button. */
export function Outcome({ message }: { message: { tone: 'good' | 'bad'; text: string } | null }) {
  return (
    <p role="status" className="flex min-w-0 items-start gap-2 text-sm font-medium">
      {message?.tone === 'good' && <CircleCheck className="size-5 shrink-0 text-emerald-400" aria-hidden="true" />}
      {message?.tone === 'bad' && <CircleAlert className="size-5 shrink-0 text-destructive" aria-hidden="true" />}
      {message?.text}
    </p>
  )
}

export function Empty({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input px-6 py-14 text-center text-muted-foreground">
      <Icon className="size-8" aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}
