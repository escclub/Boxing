import { SearchX } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { adminButton, PageHeader } from '@/components/admin/ui'
import { Link } from '@/i18n/navigation'

/** Shown inside the admin panel, for example for a team that was deleted in the meantime. */
export default async function AdminNotFound() {
  const t = await getTranslations()
  return (
    <div className="flex flex-col items-start gap-6">
      <SearchX className="size-10 text-muted-foreground" aria-hidden="true" />
      <PageHeader
        title={`${t('errors.notFoundTitle')} ${t('errors.notFoundTitleAccent')}`}
        text={t('errors.notFoundText')}
      />
      <Link href="/admin" className={adminButton()}>
        {t('admin.back')}
      </Link>
    </div>
  )
}
