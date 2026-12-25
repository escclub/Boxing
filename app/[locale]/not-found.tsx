import { getTranslations } from 'next-intl/server'
import { PageShell } from '@/components/page-shell'
import { buttonClass } from '@/components/ui/form'
import { Link } from '@/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('errors')
  return (
    <PageShell narrow title={t('notFoundTitle')} accent={t('notFoundTitleAccent')} text={t('notFoundText')}>
      <Link href="/" className={buttonClass()}>
        {t('backHome')}
      </Link>
    </PageShell>
  )
}
