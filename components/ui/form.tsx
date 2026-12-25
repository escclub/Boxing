import { cn } from '@/lib/utils'

export function Notice({ tone, children }: { tone: 'good' | 'bad' | 'info'; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-4 leading-relaxed',
        tone === 'good' && 'border-accent/60 bg-accent/10',
        tone === 'bad' && 'border-destructive bg-destructive/10',
        tone === 'info' && 'border-border bg-card',
      )}
    >
      {children}
    </div>
  )
}

const buttonStyles = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/85',
  outline: 'border border-foreground/30 hover:border-accent hover:text-accent',
  danger: 'border border-destructive text-destructive hover:bg-destructive/10',
} as const

const sizes = {
  large: 'min-h-14 px-10 text-xl',
  normal: 'min-h-12 px-7 text-lg',
  small: 'min-h-11 px-4 text-base',
} as const

/** Shared by buttons and by links that look like buttons. */
export const buttonClass = (
  variant: keyof typeof buttonStyles = 'primary',
  size: keyof typeof sizes = 'normal',
) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-display font-bold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    buttonStyles[variant],
    sizes[size],
  )
