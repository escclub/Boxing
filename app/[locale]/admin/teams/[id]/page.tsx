import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { DeleteTeam } from '@/components/admin/delete-team'
import { TeamForm } from '@/components/register/team-form'
import { StatusBadge } from '@/components/team-status'
import { Notice } from '@/components/ui/form'
import { Link } from '@/i18n/navigation'
import { domainOf } from '@/lib/account-schema'
import { updateTeamAction } from '@/lib/admin/actions'
import { getSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'
import { activeSchoolOptions, readTeam, toDraft } from '@/lib/teams/service'
import { formatDateTime } from '@/lib/time'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('team') }
}

export default async function AdminTeamPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const team = z.uuid().safeParse(id).success ? await readTeam({ id }) : null
  if (!team) notFound()

  const [t, locale, schools, options] = await Promise.all([
    getTranslations(),
    getLocale(),
    getSchools(),
    activeSchoolOptions(team.schoolId),
  ])
  const domains = schools.find((school) => school.id === team.schoolId)?.domains ?? []
  const others = team.players.filter((player) => !domains.includes(domainOf(player.email)))

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className="self-start text-accent underline-offset-4 hover:underline">
        {t('admin.back')}
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="break-words font-display text-4xl font-bold uppercase leading-tight">{team.name}</h1>
        <StatusBadge status={team.status} />
      </div>
      {others.length > 0 && (
        <Notice tone="info">
          {t('admin.otherSchool', { names: others.map((player) => player.fullName).join(', ') })}
        </Notice>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold uppercase">{t('admin.players')}</h2>
          <ol className="mt-4 divide-y divide-border">
            {team.players.map((player) => (
              <li key={player.studentId} className="grid gap-x-4 py-3 sm:grid-cols-[1.2fr_1.6fr_1fr]">
                <span className="font-medium">
                  {player.fullName}
                  {player.isLeader && <span className="ms-2 text-sm text-accent">{t('team.leader')}</span>}
                </span>
                <span className="break-all text-muted-foreground">
                  <bdi dir="ltr">{player.email}</bdi>
                </span>
                <span className="text-muted-foreground">
                  <bdi dir="ltr">{player.studentId}</bdi>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="text-sm text-muted-foreground">{t('admin.school')}</dt>
              <dd>{team.schoolName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{t('fields.leaderPhone')}</dt>
              <dd>
                <a href={`tel:${team.leaderPhone.replace(/[\s-]/g, '')}`} className="text-accent">
                  <bdi dir="ltr">{team.leaderPhone}</bdi>
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{t('admin.date')}</dt>
              <dd>{team.submittedAt ? formatDateTime(team.submittedAt, locale) : '–'}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{t('team.ranking')}</dt>
              <dd>
                <ol className="mt-1 list-inside list-decimal">
                  {team.ranking.map((club) => (
                    <li key={club}>{t(`clubs.${club}.name`)}</li>
                  ))}
                </ol>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <details className="group">
        <summary className="cursor-pointer font-display text-2xl font-bold uppercase text-accent">
          {t('admin.editTeam')}
        </summary>
        <div className="mt-5 max-w-3xl">
          <TeamForm
            mode="admin"
            schools={options}
            mixedSchools
            initial={toDraft(team)}
            save={updateTeamAction.bind(null, team.id)}
          />
        </div>
      </details>

      <details>
        <summary className="cursor-pointer font-display text-2xl font-bold uppercase text-[#ff8a8c]">
          {t('admin.deleteTeam')}
        </summary>
        <div className="mt-5 max-w-xl">
          <DeleteTeam id={team.id} name={team.name} players={team.players.length} />
        </div>
      </details>
    </div>
  )
}
