import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { ClientMessages } from '@/components/client-messages'
import { PageShell } from '@/components/page-shell'
import { TeamForm } from '@/components/register/team-form'
import { buttonClass, Notice } from '@/components/ui/form'
import { Link, redirect } from '@/i18n/navigation'
import { registrationState } from '@/lib/registration-window'
import { getCurrentUser } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { event } from '@/lib/site-config'
import { saveDraftAction, submitTeamAction } from '@/lib/teams/actions'
import type { TeamDraft } from '@/lib/teams/schema'
import { activeSchoolOptions, readDraft, readTeam } from '@/lib/teams/service'
import { formatDateTime } from '@/lib/time'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('team'))('metaRegister') }
}

function emptyTeam(schoolId: string): TeamDraft {
  return {
    name: '',
    schoolId,
    leaderPhone: '',
    players: Array.from({ length: event.squad.min }, () => ({ fullName: '', email: '', studentId: '' })),
    ranking: [],
    declaration: false,
    achievements: '',
  }
}

export default async function RegisterPage() {
  const [t, locale, user, settings] = await Promise.all([
    getTranslations(),
    getLocale(),
    getCurrentUser(),
    getSettings(),
  ])
  if (user && (await readTeam({ ownerUserId: user.id }))) redirect({ href: '/team', locale })

  const { registrationOpensAt: opensAt, registrationClosesAt: closesAt } = settings
  const state = registrationState(settings)
  const shell = {
    title: t('team.registerTitle'),
    accent: t('team.registerTitleAccent'),
    text: t('team.registerText'),
  }

  if (state !== 'open') {
    return (
      <PageShell {...shell}>
        <Notice tone="info">
          {state === 'upcoming' && t('team.upcoming', { date: formatDateTime(opensAt!, locale) })}
          {state === 'closed' && t('team.closed', { date: formatDateTime(closesAt!, locale) })}
          {state === 'unannounced' && t('team.unannounced')}
        </Notice>
      </PageShell>
    )
  }

  const deadline = closesAt && <p>{t('team.closesOn', { date: formatDateTime(closesAt, locale) })}</p>

  if (!user) {
    return (
      <PageShell {...shell}>
        <Notice tone="info">
          <div className="flex flex-col gap-4">
            <p>{t('team.needAccount')}</p>
            <p>{t('team.beforeYouStart')}</p>
            {deadline}
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up" className={buttonClass()}>
                {t('auth.signUpButton')}
              </Link>
              <Link href="/sign-in?next=/register" className={buttonClass('outline')}>
                {t('auth.signInButton')}
              </Link>
            </div>
          </div>
        </Notice>
      </PageShell>
    )
  }

  const [schools, draft] = await Promise.all([activeSchoolOptions(), readDraft(user.id)])
  const initial = draft ?? emptyTeam(schools.length === 1 ? schools[0].id : '')
  const [leader, ...others] = initial.players
  return (
    <PageShell {...shell}>
      {deadline && (
        <div className="mb-6">
          <Notice tone="info">{deadline}</Notice>
        </div>
      )}
      <ClientMessages only={['team', 'common', 'fields', 'fieldErrors', 'results', 'clubs']}>
        <TeamForm
          mode="create"
          schools={schools}
          mixedSchools={settings.mixedSchools}
          initial={{ ...initial, players: [{ ...leader, fullName: user.name, email: user.email }, ...others] }}
          save={submitTeamAction}
          saveDraft={saveDraftAction}
        />
      </ClientMessages>
    </PageShell>
  )
}
