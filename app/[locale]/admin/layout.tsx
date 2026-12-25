import { getTranslations } from 'next-intl/server'
import { AccountMenu } from '@/components/admin/account-menu'
import { AdminNav } from '@/components/admin/admin-nav'
import { Direction } from '@/components/admin/direction'
import { WindowStatus } from '@/components/admin/window-status'
import { ClientMessages } from '@/components/client-messages'
import { LeagueMark } from '@/components/site/league-mark'
import { Link } from '@/i18n/navigation'
import { requireAdmin } from '@/lib/session'
import { getSettings } from '@/lib/settings'

/** Each page checks the role again, because a layout is not re-run on every navigation. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  const [t, { leagueName }] = await Promise.all([getTranslations('admin'), getSettings()])
  const home = (
    <Link href="/admin" className="flex min-w-0 items-center gap-3">
      <LeagueMark className="h-7" />
      <span className="min-w-0">
        <span className="block truncate font-display text-lg font-bold uppercase leading-tight tracking-wide">
          {leagueName}
        </span>
        <span className="block text-xs leading-tight text-muted-foreground">{t('title')}</span>
      </span>
    </Link>
  )

  return (
    <ClientMessages
      only={['admin', 'team', 'common', 'fields', 'fieldErrors', 'results', 'clubs', 'status', 'header', 'errors']}
    >
      <Direction>
        <div className="admin min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="sticky top-0 hidden h-svh flex-col gap-8 overflow-y-auto border-e border-border bg-[#081020] p-4 pt-6 lg:flex">
            <div className="px-3">{home}</div>
            <AdminNav />
            <div className="mt-auto flex flex-col gap-3">
              <WindowStatus />
              <AccountMenu name={admin.name} email={admin.email} />
            </div>
          </aside>
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
            {home}
            <AccountMenu compact name={admin.name} email={admin.email} />
          </header>
          <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
          <AdminNav bar />
        </div>
      </Direction>
    </ClientMessages>
  )
}
