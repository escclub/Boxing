import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { adminButton } from '@/components/admin/ui'
import { Link } from '@/i18n/navigation'

export function Pager({
  page,
  pages,
  pathname,
  query = {},
}: {
  page: number
  pages: number
  pathname: string
  query?: Record<string, string>
}) {
  const t = useTranslations('admin')
  if (pages <= 1) return null
  const href = (to: number) => ({
    pathname,
    query: { ...Object.fromEntries(Object.entries(query).filter(([, value]) => value)), page: to },
  })
  return (
    <nav aria-label={t('pages')} className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} className={adminButton('outline', 'small')}>
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {t('previous')}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm tabular-nums text-muted-foreground">{t('page', { page, total: pages })}</span>
      {page < pages ? (
        <Link href={href(page + 1)} className={adminButton('outline', 'small')}>
          {t('next')}
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
