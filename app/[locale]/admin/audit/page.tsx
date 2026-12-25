import { desc } from 'drizzle-orm'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { buttonClass } from '@/components/ui/form'
import { Link } from '@/i18n/navigation'
import type { AuditAction } from '@/lib/audit'
import { requireAdmin } from '@/lib/session'
import { formatDateTime } from '@/lib/time'
import { db } from '@/src/db'
import { auditLog } from '@/src/db/schema'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('audit') }
}

const PER_PAGE = 50

function Values({ title, data }: { title: string; data: unknown }) {
  if (typeof data !== 'object' || data === null) return null
  return (
    <div className="min-w-0">
      <p className="font-semibold text-muted-foreground">{title}</p>
      <dl dir="ltr" className="mt-1 text-start">
        {Object.entries(data).map(([field, value]) => (
          <div key={field} className="py-1">
            <dt className="text-xs text-accent">{field}</dt>
            <dd className="whitespace-pre-wrap break-words">
              {Array.isArray(value) ? value.join('\n') : value === null ? '–' : String(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin('/admin/audit')
  const page = z.coerce.number().int().min(1).max(10_000).catch(1).parse((await searchParams).page)
  const [t, locale, rows, total] = await Promise.all([
    getTranslations('admin'),
    getLocale(),
    db
      .select()
      .from(auditLog)
      .orderBy(desc(auditLog.at), desc(auditLog.id))
      .limit(PER_PAGE)
      .offset((page - 1) * PER_PAGE),
    db.$count(auditLog),
  ])
  const pages = Math.max(1, Math.ceil(total / PER_PAGE))

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-4xl font-bold uppercase">{t('audit')}</h1>
        <p className="mt-2 text-muted-foreground">{t('auditText')}</p>
      </div>
      {rows.length === 0 && <p className="rounded-2xl border border-border bg-card p-6">{t('none')}</p>}
      <ol className="flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
            <p>
              <span className="font-semibold">{row.actorName}</span> {t(`actions.${row.action as AuditAction}`)}{' '}
              {row.entityLabel && <span className="font-semibold">{row.entityLabel}</span>}
            </p>
            <p className="text-sm text-muted-foreground">{formatDateTime(row.at, locale)}</p>
            {row.reason && (
              <p className="mt-2">
                {t('reason')}: {row.reason}
              </p>
            )}
            {(row.before !== null || row.after !== null) && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-accent">{t('details')}</summary>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Values title={t('before')} data={row.before} />
                  <Values title={t('after')} data={row.after} />
                </div>
              </details>
            )}
          </li>
        ))}
      </ol>
      {pages > 1 && (
        <nav className="flex items-center gap-4">
          {page > 1 && (
            <Link href={`/admin/audit?page=${page - 1}`} className={buttonClass('outline', 'small')}>
              {t('previous')}
            </Link>
          )}
          <span>{t('page', { page, total: pages })}</span>
          {page < pages && (
            <Link href={`/admin/audit?page=${page + 1}`} className={buttonClass('outline', 'small')}>
              {t('next')}
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
