import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/utils'

const inputClass =
  'h-12 w-full rounded-xl border border-input bg-background/60 px-4 text-base text-foreground placeholder:text-foreground/40 focus-visible:border-accent disabled:opacity-60 aria-[invalid=true]:border-destructive'

interface BaseProps {
  label: string
  error?: string
  hint?: string
  className?: string
}

export function TextField({
  label,
  error,
  hint,
  className,
  ...props
}: BaseProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function SelectField({
  label,
  error,
  hint,
  className,
  options,
  ...props
}: BaseProps & {
  options: readonly { value: string; label: string }[]
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'>) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={cn(inputClass, 'appearance-none pe-10 [&>option]:bg-card')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3 top-3.5 size-5 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormSection({
  title,
  step,
  description,
  compact = false,
  children,
}: {
  title: string
  step: number
  /** Without the number and the large title, for the admin panel. */
  compact?: boolean
  description?: string
  children: React.ReactNode
}) {
  return (
    <fieldset
      className={cn('min-w-0', compact ? 'pb-4' : 'rounded-3xl border border-border bg-card/80 p-4 sm:p-8')}
    >
      <legend className="sr-only">{title}</legend>
      <div className={cn('flex items-start gap-4', compact ? 'mb-4' : 'mb-6')}>
        {!compact && (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-accent font-display text-lg font-bold text-accent"
          >
            {step}
          </span>
        )}
        <div>
          <h2
            className={
              compact ? 'text-lg font-semibold' : 'font-display text-3xl font-bold uppercase leading-none tracking-wide'
            }
          >
            {title}
          </h2>
          {description && <p className={cn('text-muted-foreground', compact ? 'mt-1 text-sm' : 'mt-2')}>{description}</p>}
        </div>
      </div>
      {children}
    </fieldset>
  )
}
