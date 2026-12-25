import { ArrowLeft, PencilLine, Trash2 } from 'lucide-react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { DeleteTeam } from '@/components/admin/delete-team'
import { EditTeam } from '@/components/admin/edit-team'
import { StatusPill } from '@/components/admin/status-pill'
import { Disclosure, PageHeader, Panel, Tag } from '@/components/admin/ui'
import { Link } from '@/i18n/navigation'
import { domainOf } from '@/lib/account-schema'
import { getSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'
import { clubs, crestClass } from '@/lib/site-config'
import { activeSchoolOptions, readTeam, toDraft } from '@/lib/teams/service'
import { formatDateTime } from '@/lib/time'
import { cn } from '@/lib/utils'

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin"
          className="inline-flex min-h-9 items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {t('admin.back')}
        </Link>
        <PageHeader title={team.name}>
          <StatusPill status={team.status} />
        </PageHeader>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem] xl:grid-rows-[auto_auto_1fr]">
        <Panel
          title={
            <>
              {t('admin.players')}{' '}
              <span className="font-normal tabular-nums text-muted-foreground">{team.players.length}</span>
            </>
          }
        >
          <ol className="divide-y divide-border">
            {team.players.map((player, index) => (
              <li
                key={player.studentId}
                className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 px-5 py-3.5 md:grid-cols-[1.75rem_minmax(0,1.1fr)_minmax(0,1.3fr)_8rem] md:items-center"
              >
                <span aria-hidden="true" className="tabular-nums text-muted-foreground">
                  {index + 1}
                </span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                  <span className="break-words">{player.fullName}</span>
                  {player.isLeader && <Tag tone="info">{t('team.leader')}</Tag>}
                  {!domains.includes(domainOf(player.email)) && (
                    <Tag tone="warning">{t('admin.otherSchool')}</Tag>
                  )}
                </span>
                <span className="col-start-2 break-all text-sm text-muted-foreground md:col-start-auto">
                  <bdi dir="ltr">{player.email}</bdi>
                </span>
                <span className="col-start-2 text-sm tabular-nums text-muted-foreground md:col-start-auto">
                  <bdi dir="ltr">{player.studentId}</bdi>
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="grid items-start gap-6 sm:grid-cols-2 xl:col-start-2 xl:row-span-3 xl:row-start-1 xl:grid-cols-1">
          <Panel title={t('admin.details')}>
            <dl className="flex flex-col gap-4 p-5">
              <div>
                <dt className="text-sm text-muted-foreground">{t('admin.school')}</dt>
                <dd className="mt-0.5 font-medium">{team.schoolName}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t('fields.leaderPhone')}</dt>
                <dd className="mt-0.5 font-medium">
                  <a
                    href={`tel:${team.leaderPhone.replace(/[\s-]/g, '')}`}
                    className="text-accent underline-offset-4 hover:underline"
                  >
                    <bdi dir="ltr">{team.leaderPhone}</bdi>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t('admin.date')}</dt>
                <dd className="mt-0.5 font-medium">
                  {team.submittedAt ? formatDateTime(team.submittedAt, locale) : '–'}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title={t('team.ranking')}>
            <ol className="flex flex-col gap-1 p-3">
              {team.ranking.map((id, index) => {
                const club = clubs.find((item) => item.id === id)
                return (
                  <li key={id} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                    <span className="w-4 text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                    {club && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={club.logo}
                        alt=""
                        width={club.logoSize[0]}
                        height={club.logoSize[1]}
                        className={cn('size-7 object-contain', crestClass(id))}
                      />
                    )}
                    <span className="text-sm font-medium">{t(`clubs.${id}.name`)}</span>
                  </li>
                )
              })}
            </ol>
          </Panel>
        </div>

        <Disclosure icon={PencilLine} title={t('admin.editTeam')} text={t('admin.editTeamText')}>
          <EditTeam id={team.id} schools={options} initial={toDraft(team)} />
        </Disclosure>

        <Disclosure icon={Trash2} danger title={t('admin.deleteTeam')} text={t('admin.deleteTeamShort')}>
          <DeleteTeam id={team.id} name={team.name} players={team.players.length} />
        </Disclosure>
      </div>
    </div>
  )
}
