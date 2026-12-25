import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PageShell } from '@/components/page-shell'
import { buttonClass } from '@/components/ui/form'
import { Link } from '@/i18n/navigation'
import { getCurrentUser } from '@/lib/session'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth')
  return { title: `${t('verifiedTitle')} ${t('verifiedTitleAccent')}` }
}

/** The link in the verification email ends here. */
export default async function VerifiedPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [t, user, { error }] = await Promise.all([getTranslations('auth'), getCurrentUser(), searchParams])
  if (error && !user) {
    return (
      <PageShell
        narrow
        title={t('verifyFailedTitle')}
        accent={t('verifyFailedTitleAccent')}
        text={t('verifyFailedText')}
      >
        <Link href="/sign-in" className={buttonClass()}>
          {t('signInButton')}
        </Link>
      </PageShell>
    )
  }
  return (
    <PageShell narrow title={t('verifiedTitle')} accent={t('verifiedTitleAccent')} text={t('verifiedText')}>
      <Link href={user ? '/register' : '/sign-in'} className={buttonClass()}>
        {user ? t('continue') : t('signInButton')}
      </Link>
    </PageShell>
  )
}
