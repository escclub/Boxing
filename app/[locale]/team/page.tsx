import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { ClientMessages } from '@/components/client-messages'
import { PageShell } from '@/components/page-shell'
import { TeamForm } from '@/components/register/team-form'
import { StatusBadge } from '@/components/team-status'
import { buttonClass, Notice } from '@/components/ui/form'
import { Link } from '@/i18n/navigation'
import { registrationState } from '@/lib/registration-window'
import { requireUser } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { updateOwnTeamAction } from '@/lib/teams/actions'
import { activeSchoolOptions, readDraft, readTeam, toDraft } from '@/lib/teams/service'
import { formatDateTime } from '@/lib/time'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('team'))('metaTeam') }
}

const statusText = {
  draft: 'statusSubmitted',
  submitted: 'statusSubmitted',
  accepted: 'statusAccepted',
  waitlisted: 'statusWaitlisted',
  rejected: 'statusRejected',
} as const

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const user = await requireUser('/team')
  const [t, locale, settings, team, { submitted }] = await Promise.all([
    getTranslations(),
    getLocale(),
    getSettings(),
    readTeam({ ownerUserId: user.id }),
    searchParams,
  ])
  const shell = { title: t('team.myTeamTitle'), accent: t('team.myTeamTitleAccent') }
  const open = registrationState(settings) === 'open'

  if (!team) {
    const draft = await readDraft(user.id)
    return (
      <PageShell {...shell}>
        <Notice tone="info">
          <div className="flex flex-col items-start gap-4">
            <p>{draft ? t('team.draftWaiting') : t('team.noTeam')}</p>
            <Link href="/register" className={buttonClass()}>
              {draft ? t('team.finishDraft') : t('header.registerLong')}
            </Link>
          </div>
        </Notice>
      </PageShell>
    )
  }

  const editable = open && team.status !== 'rejected'
  return (
    <PageShell {...shell}>
      <div className="flex flex-col gap-6">
        {submitted && <Notice tone="good">{t('team.submittedNow')}</Notice>}
        <section className="rounded-3xl border border-border bg-card/80 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl font-bold uppercase leading-tight">{team.name}</h2>
            <StatusBadge status={team.status} />
          </div>
          <p className="mt-2 text-muted-foreground">{team.schoolName}</p>
          <p className="mt-4 leading-relaxed">{t(`team.${statusText[team.status]}`)}</p>
          {team.submittedAt && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('team.submittedOn', { date: formatDateTime(team.submittedAt, locale) })}
            </p>
          )}
          {editable && settings.registrationClosesAt && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('team.closesOn', { date: formatDateTime(settings.registrationClosesAt, locale) })}
            </p>
          )}
          {!open && <p className="mt-2 text-sm text-muted-foreground">{t('team.locked')}</p>}
        </section>

        {editable ? (
          <section aria-labelledby="edit-team">
            <h2 id="edit-team" className="mb-4 font-display text-3xl font-bold uppercase">
              {t('team.edit')}
            </h2>
            <ClientMessages only={['team', 'common', 'fields', 'fieldErrors', 'results', 'clubs']}>
              <TeamForm
                mode="edit"
                schools={await activeSchoolOptions(team.schoolId)}
                mixedSchools={settings.mixedSchools}
                initial={toDraft(team)}
                save={updateOwnTeamAction}
              />
            </ClientMessages>
          </section>
        ) : (
          <section className="grid gap-6 rounded-3xl border border-border bg-card/80 p-5 sm:grid-cols-2 sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase">{t('team.squad')}</h2>
              <ol className="mt-3 flex flex-col gap-2">
                {team.players.map((player) => (
                  <li key={player.studentId}>
                    {player.fullName}
                    {player.isLeader && <span className="ms-2 text-sm text-accent">{t('team.leader')}</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold uppercase">{t('team.ranking')}</h2>
              <ol className="mt-3 flex list-inside list-decimal flex-col gap-2">
                {team.ranking.map((club) => (
                  <li key={club}>{t(`clubs.${club}.name`)}</li>
                ))}
              </ol>
            </div>
          </section>
        )}
      </div>
    </PageShell>
  )
}
