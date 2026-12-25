import { getTranslations } from 'next-intl/server'
import { AdminNav } from '@/components/admin/admin-nav'
import { ClientMessages } from '@/components/client-messages'
import { requireAdmin } from '@/lib/session'

/** Each page checks the role again, because a layout is not re-run on every navigation. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  const t = await getTranslations('admin')
  return (
    <ClientMessages only={['admin', 'team', 'common', 'fields', 'fieldErrors', 'results', 'clubs', 'status']}>
      <main className="mx-auto min-h-svh max-w-7xl px-4 pb-24 pt-24 sm:px-6 lg:px-8">
        <p className="font-display text-base font-semibold uppercase tracking-[0.22em] text-accent">{t('title')}</p>
        <AdminNav />
        <div className="mt-8">{children}</div>
      </main>
    </ClientMessages>
  )
}
