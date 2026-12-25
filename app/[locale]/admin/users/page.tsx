import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { Filters } from '@/components/admin/filters'
import { UserControls } from '@/components/admin/user-controls'
import { buttonClass } from '@/components/ui/form'
import { getPathname, Link } from '@/i18n/navigation'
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
  const pageLink = (page: number) => ({ pathname: '/admin/users', query: { ...filters, page } })

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl font-bold uppercase">
        {t('admin.users')} <span className="text-accent">{total}</span>
      </h1>
      <Filters
        action={getPathname({ href: '/admin/users', locale })}
        search={{ label: t('admin.searchUsers'), value: filters.q }}
        selects={[
          {
            name: 'role',
            label: t('admin.role'),
            value: filters.role,
            options: [
              { value: '', label: t('admin.all') },
              ...userRoleEnum.enumValues.map((role) => ({ value: role, label: t(`admin.${role}`) })),
            ],
          },
        ]}
        apply={t('admin.apply')}
        clear={t('admin.clear')}
      />

      {rows.length === 0 && <p className="rounded-2xl border border-border bg-card p-6">{t('admin.none')}</p>}
      <ul className="flex flex-col gap-3">
        {rows.map((user) => (
          <li
            key={user.id}
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="min-w-0">
              <p className="font-semibold">
                {user.name} <span className="font-normal text-muted-foreground">({user.displayName})</span>
                {user.id === admin.id && <span className="ms-2 text-sm text-accent">{t('admin.you')}</span>}
              </p>
              <p className="break-all text-sm text-muted-foreground">
                <bdi dir="ltr">{user.email}</bdi>
              </p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                <span>{t('admin.joined', { date: formatDate(user.createdAt, locale) })}</span>
                {!user.emailVerified && <span className="text-amber-200">{t('admin.notVerified')}</span>}
                {user.blockedAt && <span className="text-[#ff8a8c]">{t('admin.blocked')}</span>}
                {user.teamId && (
                  <Link href={`/admin/teams/${user.teamId}`} className="text-accent hover:underline">
                    {user.teamName}
                  </Link>
                )}
              </p>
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

      {pages > 1 && (
        <nav className="flex items-center gap-4">
          {filters.page > 1 && (
            <Link href={pageLink(filters.page - 1)} className={buttonClass('outline', 'small')}>
              {t('admin.previous')}
            </Link>
          )}
          <span>{t('admin.page', { page: filters.page, total: pages })}</span>
          {filters.page < pages && (
            <Link href={pageLink(filters.page + 1)} className={buttonClass('outline', 'small')}>
              {t('admin.next')}
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
