import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ResetPasswordForm } from '@/components/auth/auth-forms'
import { PageShell } from '@/components/page-shell'

export async function generateMetadata(): Promise<Metadata> {
  // The address contains the secret token, so never pass it on to other sites.
  return { title: (await getTranslations('auth'))('resetButton'), referrer: 'no-referrer' }
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const [t, { token }] = await Promise.all([getTranslations('auth'), searchParams])
  return (
    <PageShell narrow title={t('resetTitle')} accent={t('resetTitleAccent')}>
      <ResetPasswordForm token={typeof token === 'string' ? token : null} />
    </PageShell>
  )
}
