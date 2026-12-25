import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ForgotPasswordForm } from '@/components/auth/auth-forms'
import { PageShell } from '@/components/page-shell'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('forgotLink') }
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations('auth')
  return (
    <PageShell narrow title={t('forgotTitle')} accent={t('forgotTitleAccent')} text={t('forgotText')}>
      <ForgotPasswordForm />
    </PageShell>
  )
}
