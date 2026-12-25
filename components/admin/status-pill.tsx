import { CircleCheck, CircleX, Clock3, Inbox, PencilLine, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { TeamStatus } from '@/lib/teams/service'
import { cn } from '@/lib/utils'

/** Each status has its own colour and its own sign, so it never depends on colour alone. */
const looks: Record<TeamStatus, { icon: LucideIcon; ink: string; fill: string }> = {
  submitted: { icon: Inbox, ink: 'text-[#59c2ff]', fill: 'bg-[#59c2ff]/12' },
  accepted: { icon: CircleCheck, ink: 'text-emerald-400', fill: 'bg-emerald-400/12' },
  waitlisted: { icon: Clock3, ink: 'text-amber-400', fill: 'bg-amber-400/12' },
  rejected: { icon: CircleX, ink: 'text-[#ff7b7e]', fill: 'bg-[#ff7b7e]/12' },
  draft: { icon: PencilLine, ink: 'text-muted-foreground', fill: 'bg-foreground/8' },
}

export function StatusIcon({ status, className }: { status: TeamStatus; className?: string }) {
  const { icon: Icon, ink } = looks[status]
  return <Icon className={cn('size-4 shrink-0', ink, className)} aria-hidden="true" />
}

export function StatusPill({ status }: { status: TeamStatus }) {
  const t = useTranslations('status')
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md py-1 pe-2.5 ps-2 text-sm font-medium',
        looks[status].fill,
      )}
    >
      <StatusIcon status={status} />
      {t(status)}
    </span>
  )
}
