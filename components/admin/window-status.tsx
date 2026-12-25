import { getLocale, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { registrationState } from '@/lib/registration-window'
import { getSettings } from '@/lib/settings'
import { formatDateTime } from '@/lib/time'
import { cn } from '@/lib/utils'

/** Whether teams can register right now, and what changes next. Opens the settings. */
export async function WindowStatus({ className }: { className?: string }) {
  const [t, locale, settings] = await Promise.all([getTranslations('admin'), getLocale(), getSettings()])
  const state = registrationState(settings)
  const { registrationOpensAt: opens, registrationClosesAt: closes } = settings
  const on = (date: string) => ({ date: formatDateTime(date, locale) })
  const detail = {
    unannounced: null,
    upcoming: opens && t('opensOn', on(opens)),
    open: closes && t('closesOn', on(closes)),
    closed: closes && t('closedOn', on(closes)),
  }[state]

  return (
    <Link
      href="/admin/settings"
      className={cn('flex gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-accent', className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-1.5 size-2.5 shrink-0 rounded-full',
          state === 'open' ? 'bg-emerald-400' : state === 'upcoming' ? 'bg-amber-400' : 'border-2 border-muted-foreground',
        )}
      />
      <span className="min-w-0 text-sm">
        <span className="block font-semibold">{t(`window.${state}`)}</span>
        {detail && <span className="mt-0.5 block text-muted-foreground">{detail}</span>}
      </span>
    </Link>
  )
}
