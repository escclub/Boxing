import { desc } from 'drizzle-orm'
import { Download, GraduationCap, History, Shirt, SlidersHorizontal, UserRound, type LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { Pager } from '@/components/admin/pager'
import { Empty, PageHeader } from '@/components/admin/ui'
import type { AuditAction } from '@/lib/audit'
import { requireAdmin } from '@/lib/session'
import { clubIds } from '@/lib/site-config'
import { formatDate, formatDateTime, formatTime } from '@/lib/time'
import { db } from '@/src/db'
import { auditLog, teamStatusEnum, userRoleEnum } from '@/src/db/schema'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('audit') }
}

const PER_PAGE = 50

const icons: Record<string, LucideIcon> = {
  team: Shirt,
  user: UserRound,
  school: GraduationCap,
  settings: SlidersHorizontal,
  export: Download,
}

const fieldsOf = (data: unknown) =>
  typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null

/** The names the forms use for the fields. A field without one is shown as it is stored. */
const fieldLabels = {
  status: 'admin.status',
  school: 'admin.school',
  leaderPhone: 'fields.leaderPhone',
  players: 'admin.players',
  ranking: 'team.ranking',
  leagueName: 'admin.leagueName',
  registrationOpensAt: 'admin.opensAt',
  registrationClosesAt: 'admin.closesAt',
  mixedSchools: 'admin.mixedSchools',
  domains: 'admin.domains',
  teamSlots: 'admin.teamSlots',
  active: 'admin.active',
  role: 'admin.role',
  blocked: 'admin.blocked',
  emailVerified: 'admin.emailVerified',
} as const

const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T)

/** What each field was and what it became. */
async function Changes({ type, before, after }: { type: string; before: unknown; after: unknown }) {
  const [all, locale] = await Promise.all([getTranslations(), getLocale()])
  const t = await getTranslations('admin')

  const label = (field: string) => {
    if (field === 'name') return type === 'team' ? all('fields.teamName') : t('schoolName')
    return field in fieldLabels ? all(fieldLabels[field as keyof typeof fieldLabels]) : field
  }
  const show = (field: string, value: unknown): string => {
    if (Array.isArray(value)) return value.map((item) => show(field, item)).join('\n') || '–'
    if (value === null || value === undefined || value === '') return '–'
    if (typeof value === 'boolean') return t(value ? 'yes' : 'no')
    if (field === 'ranking' && oneOf(clubIds, value)) return all(`clubs.${value}.name`)
    if (field === 'role' && oneOf(userRoleEnum.enumValues, value)) return t(value)
    if (field === 'status' && oneOf(teamStatusEnum.enumValues, value)) return all(`status.${value}`)
    if (/^registration(Opens|Closes)At$/.test(field)) return formatDateTime(String(value), locale)
    return String(value)
  }

  const sides = [
    { title: t('before'), data: fieldsOf(before) },
    { title: t('after'), data: fieldsOf(after) },
  ].filter((side) => side.data !== null)
  if (sides.length === 0) return null
  const fields = [...new Set(sides.flatMap((side) => Object.keys(side.data!)))]
  return (
    <details className="group mt-2">
      <summary className="inline-flex min-h-9 cursor-pointer items-center text-sm text-accent underline-offset-4 hover:underline">
        {t('details')}
      </summary>
      <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-background">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 text-start font-medium">
                {t('field')}
              </th>
              {sides.map((side) => (
                <th key={side.title} scope="col" className="px-4 py-2 text-start font-medium">
                  {side.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {fields.map((field) => (
              <tr key={field} className="align-top">
                <th scope="row" className="px-4 py-2 text-start font-medium">
                  {label(field)}
                </th>
                {sides.map((side) => (
                  <td key={side.title} className="whitespace-pre-wrap break-words px-4 py-2 text-muted-foreground">
                    <bdi>{show(field, side.data![field])}</bdi>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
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
  const days = Map.groupBy(rows, (row) => formatDate(row.at, locale))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('audit')} text={t('auditText')} />
      {rows.length === 0 && <Empty icon={History}>{t('none')}</Empty>}
      {[...days].map(([day, entries]) => (
        <section key={day}>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">{day}</h2>
          <ol className="divide-y divide-border rounded-2xl border border-border bg-card">
            {entries.map((row) => {
              const Icon = icons[row.entityType] ?? History
              return (
                <li key={row.id} className="flex gap-4 px-4 py-4 sm:px-5">
                  <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="min-w-0 break-words">
                        <bdi className="font-semibold">{row.actorName}</bdi>{' '}
                        {t(`actions.${row.action as AuditAction}`)}{' '}
                        {row.entityLabel && <bdi className="font-semibold">{row.entityLabel}</bdi>}
                      </p>
                      <time dateTime={row.at.toISOString()} className="text-sm tabular-nums text-muted-foreground">
                        {formatTime(row.at, locale)}
                      </time>
                    </div>
                    {row.reason && (
                      <p className="mt-1 break-words text-sm text-muted-foreground">
                        {t('labelled', { label: t('reason'), value: row.reason })}
                      </p>
                    )}
                    <Changes type={row.entityType} before={row.before} after={row.after} />
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PER_PAGE))} pathname="/admin/audit" />
    </div>
  )
}
