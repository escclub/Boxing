import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { SignUpForm } from '@/components/auth/auth-forms'
import { PageShell } from '@/components/page-shell'
import { redirect } from '@/i18n/navigation'
import { activeSchools, getSchools } from '@/lib/schools'
import { getCurrentUser } from '@/lib/session'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('signUpButton') }
}

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect({ href: '/team', locale: await getLocale() })
  const [t, schools] = await Promise.all([getTranslations('auth'), getSchools()])
  return (
    <PageShell narrow title={t('signUpTitle')} accent={t('signUpTitleAccent')} text={t('signUpText')}>
      <SignUpForm domains={activeSchools(schools).flatMap((school) => school.domains)} />
    </PageShell>
  )
}
