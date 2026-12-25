import { SearchX } from 'lucide-react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { Filters } from '@/components/admin/filters'
import { Pager } from '@/components/admin/pager'
import { Empty, PageHeader, Tag } from '@/components/admin/ui'
import { UserControls } from '@/components/admin/user-controls'
import { Link } from '@/i18n/navigation'
import { listUsers, USERS_PER_PAGE } from '@/lib/admin/users'
import { requireAdmin } from '@/lib/session'
import { formatDate } from '@/lib/time'
import { userRoleEnum } from '@/src/db/schema'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('users') }
}

const filterSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  role: z.enum(userRoleEnum.enumValues).or(z.literal('')).catch(''),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
})

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const admin = await requireAdmin('/admin/users')
  const filters = filterSchema.parse(await searchParams)
  const [t, locale, { rows, total }] = await Promise.all([getTranslations(), getLocale(), listUsers(filters)])
  const pages = Math.max(1, Math.ceil(total / USERS_PER_PAGE))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('admin.users')} />
      <Filters
        search={{ label: t('admin.searchUsers'), value: filters.q }}
        tabs={{
          name: 'role',
          label: t('admin.role'),
          value: filters.role,
          options: [
            { value: '', label: t('admin.all') },
            ...userRoleEnum.enumValues.map((role) => ({ value: role, label: t(`admin.${role}`) })),
          ],
        }}
        results={total}
      />

      {rows.length === 0 ? (
        <Empty icon={SearchX}>{t('admin.none')}</Empty>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((user) => (
            <li
              key={user.id}
              className="grid gap-x-6 gap-y-4 p-4 sm:px-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] lg:items-center"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="break-words font-semibold">{user.name}</span>
                  <span className="text-sm text-muted-foreground">({user.displayName})</span>
                  {user.id === admin.id && <Tag tone="info">{t('admin.you')}</Tag>}
                  {!user.emailVerified && <Tag tone="warning">{t('admin.notVerified')}</Tag>}
                  {user.blockedAt && <Tag tone="bad">{t('admin.blocked')}</Tag>}
                </p>
                <p className="mt-0.5 break-all text-sm text-muted-foreground">
                  <bdi dir="ltr">{user.email}</bdi>
                </p>
              </div>
              <div className="min-w-0 text-sm text-muted-foreground">
                {user.teamId && (
                  <Link
                    href={`/admin/teams/${user.teamId}`}
                    className="block break-words font-medium text-accent underline-offset-4 hover:underline"
                  >
                    {user.teamName}
                  </Link>
                )}
                {t('admin.joined', { date: formatDate(user.createdAt, locale) })}
              </div>
              <UserControls
                id={user.id}
                name={user.name}
                role={user.role}
                verified={user.emailVerified}
                blocked={Boolean(user.blockedAt)}
                isSelf={user.id === admin.id}
              />
            </li>
          ))}
        </ul>
      )}

      <Pager page={filters.page} pages={pages} pathname="/admin/users" query={{ q: filters.q, role: filters.role }} />
    </div>
  )
}
