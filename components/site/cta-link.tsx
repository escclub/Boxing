import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 font-display text-lg font-bold uppercase tracking-wider transition-colors'

const variants = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/85',
  outline: 'border border-foreground/30 text-foreground hover:border-accent hover:text-accent',
} as const

export function CtaLink({
  href,
  variant = 'primary',
  className,
  children,
}: {
  href: string
  variant?: keyof typeof variants
  className?: string
  children: React.ReactNode
}) {
  return (
    <Link href={href} className={cn(base, variants[variant], className)}>
      {children}
    </Link>
  )
}
