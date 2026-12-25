import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { SignInForm } from '@/components/auth/auth-forms'
import { PageShell } from '@/components/page-shell'
import { redirect } from '@/i18n/navigation'
import { getCurrentUser } from '@/lib/session'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('signInButton') }
}

/** Only pages of this site; anything else could send the visitor to a fake sign-in page. */
function safePath(next: unknown) {
  return typeof next === 'string' && /^\/(?![/\\])[\w\-/]*$/.test(next) ? next : '/team'
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safePath((await searchParams).next)
  if (await getCurrentUser()) redirect({ href: next, locale: await getLocale() })
  const t = await getTranslations('auth')
  return (
    <PageShell narrow title={t('signInTitle')} accent={t('signInTitleAccent')} text={t('signInText')}>
      <SignInForm next={next} />
    </PageShell>
  )
}
