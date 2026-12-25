import { Download } from 'lucide-react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Filters } from '@/components/admin/filters'
import { StatusBadge } from '@/components/team-status'
import { buttonClass } from '@/components/ui/form'
import { getPathname, Link } from '@/i18n/navigation'
import { countByStatus, filterSchema, listRegistrations } from '@/lib/admin/registrations'
import { getSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'
import { formatDateTime } from '@/lib/time'
import { teamStatusEnum } from '@/src/db/schema'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('registrations') }
}

export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAdmin()
  const filters = filterSchema.parse(await searchParams)
  const [t, locale, rows, counts, schools] = await Promise.all([
    getTranslations(),
    getLocale(),
    listRegistrations(filters),
    countByStatus(),
    getSchools(),
  ])
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
  const nameOf = (name: string) => name || t('admin.unnamed')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold uppercase">{t('admin.registrations')}</h1>
        <p className="rounded-full border border-accent px-4 py-1.5 font-semibold text-accent">
          {t('admin.accepted', { count: counts.accepted })}
        </p>
      </div>

      <Filters
        action={getPathname({ href: '/admin', locale })}
        search={{ label: t('admin.searchTeams'), value: filters.q }}
        selects={[
          {
            name: 'status',
            label: t('admin.status'),
            value: filters.status,
            options: [
              { value: '', label: t('admin.all') },
              ...teamStatusEnum.enumValues.map((status) => ({
                value: status,
                label: `${t(`status.${status}`)} (${counts[status]})`,
              })),
            ],
          },
          {
            name: 'school',
            label: t('admin.school'),
            value: filters.school,
            options: [
              { value: '', label: t('admin.all') },
              ...schools.map((school) => ({ value: school.id, label: school.name })),
            ],
          },
        ]}
        apply={t('admin.apply')}
        clear={t('admin.clear')}
      />

      <div className="flex flex-wrap items-center gap-3">
        {(['teams', 'emails'] as const).map((kind) => (
          <a key={kind} href={`/api/admin/export/${kind}?${query}`} download className={buttonClass('outline', 'small')}>
            <Download className="size-4" aria-hidden="true" />
            {kind === 'teams' ? t('admin.exportSheet') : t('admin.exportEmails')}
          </a>
        ))}
        <p className="text-sm text-muted-foreground">{t('admin.exportNote')}</p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6">{t('admin.none')}</p>
      ) : (
        <>
          {/* Phones: one card per team. */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id ?? row.leaderEmail} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <TeamLink id={row.id} name={nameOf(row.name)} />
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-2">{row.leaderName}</p>
                <p className="break-all text-sm text-muted-foreground" dir="ltr">
                  {row.leaderEmail}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {row.school ?? '–'} · {t('admin.players')}: {row.playerCount}
                </p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-2xl border border-border md:block">
            <table className="w-full text-start">
              <thead className="bg-card text-sm text-muted-foreground">
                <tr>
                  {(['team', 'status', 'school', 'leader', 'players', 'date'] as const).map((column) => (
                    <th key={column} scope="col" className="px-4 py-3 text-start font-medium">
                      {t(`admin.${column}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id ?? row.leaderEmail} className="border-t border-border align-top">
                    <td className="px-4 py-3">
                      <TeamLink id={row.id} name={nameOf(row.name)} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">{row.school ?? '–'}</td>
                    <td className="px-4 py-3">
                      {row.leaderName}
                      <span className="block text-sm text-muted-foreground" dir="ltr">
                        {row.leaderEmail}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.playerCount}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {row.date ? formatDateTime(row.date, locale) : '–'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function TeamLink({ id, name }: { id: string | null; name: string }) {
  const className = 'font-semibold break-words'
  if (!id) return <span className={className}>{name}</span>
  return (
    <Link href={`/admin/teams/${id}`} className={`${className} text-accent underline-offset-4 hover:underline`}>
      {name}
    </Link>
  )
}
