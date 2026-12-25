import { useTranslations } from 'next-intl'
import type { TeamStatus } from '@/lib/teams/service'
import { cn } from '@/lib/utils'

const styles: Record<TeamStatus, string> = {
  draft: 'border-foreground/30 text-muted-foreground',
  submitted: 'border-accent text-accent',
  accepted: 'border-emerald-400 text-emerald-300',
  waitlisted: 'border-amber-300 text-amber-200',
  rejected: 'border-destructive text-[#ff8a8c]',
}

export function StatusBadge({ status }: { status: TeamStatus }) {
  const t = useTranslations('status')
  return (
    <span
      className={cn('inline-block whitespace-nowrap rounded-full border px-3 py-1 text-sm font-semibold', styles[status])}
    >
      {t(status)}
    </span>
  )
}
