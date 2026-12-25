import { SearchX } from 'lucide-react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Filters } from '@/components/admin/filters'
import { Places } from '@/components/admin/places'
import { StatusPill } from '@/components/admin/status-pill'
import { Empty, PageHeader } from '@/components/admin/ui'
import { WindowStatus } from '@/components/admin/window-status'
import { Link } from '@/i18n/navigation'
import { countByStatus, filterSchema, listRegistrations } from '@/lib/admin/registrations'
import { getSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'
import { formatDateTime } from '@/lib/time'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('registrations') }
}

/** Drafts come last: they are not registrations yet. */
const statuses = ['submitted', 'accepted', 'waitlisted', 'rejected', 'draft'] as const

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
  const nameOf = (name: string) => name || t('admin.unnamed')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('admin.registrations')}>
        <Places accepted={counts.accepted} />
      </PageHeader>
      <WindowStatus className="lg:hidden" />

      <Filters
        search={{ label: t('admin.searchTeams'), value: filters.q }}
        tabs={{
          name: 'status',
          label: t('admin.status'),
          value: filters.status,
          options: [
            { value: '', label: t('admin.all'), count: Object.values(counts).reduce((sum, count) => sum + count, 0) },
            ...statuses.map((status) => ({
              value: status,
              label: t(`status.${status}`),
              count: counts[status],
              status,
            })),
          ],
        }}
        selects={[
          {
            name: 'school',
            label: t('admin.school'),
            value: filters.school,
            options: [
              { value: '', label: t('admin.allSchools') },
              ...schools.map((school) => ({ value: school.id, label: school.name })),
            ],
          },
        ]}
        results={rows.length}
        exports
      />

      {rows.length === 0 ? (
        <Empty icon={SearchX}>{t('admin.none')}</Empty>
      ) : (
        <>
          {/* Phones: one card per team. */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((row) => (
              <li
                key={row.id ?? row.leaderEmail}
                className="relative rounded-2xl border border-border bg-card p-4 has-[a:hover]:border-accent"
              >
                <div className="flex items-start justify-between gap-3">
                  <TeamLink id={row.id} name={nameOf(row.name)} />
                  <StatusPill status={row.status} />
                </div>
                <p className="mt-3 text-sm">{row.leaderName}</p>
                <p className="break-all text-sm text-muted-foreground">
                  <bdi dir="ltr">{row.leaderEmail}</bdi>
                </p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
                  <span>{row.school ?? '–'}</span>
                  <span>
                    {t('admin.labelled', { label: t('admin.players'), value: row.playerCount })}
                  </span>
                </p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  {(['team', 'status', 'leader', 'school', 'players', 'date'] as const).map((column) => (
                    <th key={column} scope="col" className="whitespace-nowrap px-5 py-3 text-start font-medium">
                      {t(`admin.${column}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  // The link covers the whole row, so a click anywhere opens the team. The clip keeps it
                  // inside its row in browsers that ignore `relative` on table rows.
                  <tr key={row.id ?? row.leaderEmail} className={row.id ? 'relative [clip-path:inset(0)] hover:bg-muted/60' : undefined}>
                    <td className="max-w-64 px-5 py-4 text-[0.9375rem]">
                      <TeamLink id={row.id} name={nameOf(row.name)} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusPill status={row.status} />
                    </td>
                    <td className="px-5 py-4">
                      {row.leaderName}
                      <span className="block text-muted-foreground">
                        <bdi dir="ltr">{row.leaderEmail}</bdi>
                      </span>
                    </td>
                    <td className="px-5 py-4">{row.school ?? '–'}</td>
                    <td className="px-5 py-4 tabular-nums">{row.playerCount}</td>
                    <td className="px-5 py-4 text-muted-foreground">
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
  if (!id) return <span className="break-words font-semibold text-muted-foreground">{name}</span>
  return (
    <Link
      href={`/admin/teams/${id}`}
      className="break-words font-semibold after:absolute after:inset-0 after:rounded-2xl hover:text-accent focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent md:after:rounded-none"
    >
      {name}
    </Link>
  )
}
