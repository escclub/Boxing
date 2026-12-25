import 'server-only'
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { teamDraftSchema } from '@/lib/teams/schema'
import type { TeamStatus } from '@/lib/teams/service'
import { db } from '@/src/db'
import {
  clubs,
  players,
  schoolDomains,
  schools,
  teamClubPreferences,
  teamDrafts,
  teams,
  teamStatusEnum,
  users,
} from '@/src/db/schema'

/** Read from the address bar; anything unexpected counts as "no filter". */
export const filterSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  status: z.enum(teamStatusEnum.enumValues).or(z.literal('')).catch(''),
  school: z.uuid().or(z.literal('')).catch(''),
})

export type Filters = z.infer<typeof filterSchema>

const contains = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`

function teamConditions({ q, status, school }: Filters): SQL | undefined {
  const text = contains(q)
  return and(
    status ? eq(teams.status, status) : undefined,
    school ? eq(teams.schoolId, school) : undefined,
    q
      ? or(
          ilike(teams.name, text),
          ilike(teams.leaderPhone, text),
          sql`exists (select 1 from ${players} where ${players.teamId} = ${teams.id} and (
            ${ilike(players.fullName, text)} or ${ilike(players.email, text)} or ${ilike(players.studentId, text)}))`,
        )
      : undefined,
  )
}

export interface RegistrationRow {
  /** Null for a draft, which has no page of its own yet. */
  id: string | null
  name: string
  status: TeamStatus
  school: string | null
  leaderName: string
  leaderEmail: string
  playerCount: number
  date: Date | null
}

export async function listRegistrations(filters: Filters): Promise<RegistrationRow[]> {
  const submitted =
    filters.status === 'draft'
      ? []
      : await db
          .select({
            id: teams.id,
            name: teams.name,
            status: teams.status,
            school: schools.name,
            leaderName: sql<string>`max(${players.fullName}) filter (where ${players.isLeader})`,
            leaderEmail: sql<string>`max(${players.email}) filter (where ${players.isLeader})`,
            playerCount: count(players.id),
            date: teams.submittedAt,
          })
          .from(teams)
          .innerJoin(schools, eq(schools.id, teams.schoolId))
          .innerJoin(players, eq(players.teamId, teams.id))
          .where(teamConditions(filters))
          .groupBy(teams.id, schools.name)
          .orderBy(desc(teams.submittedAt))

  if (filters.status && filters.status !== 'draft') return submitted
  return [...submitted, ...(await listDrafts(filters))]
}

async function listDrafts({ q, school }: Filters): Promise<RegistrationRow[]> {
  const rows = await db
    .select({ data: teamDrafts.data, date: teamDrafts.updatedAt, leaderName: users.name, leaderEmail: users.email })
    .from(teamDrafts)
    .innerJoin(users, eq(users.id, teamDrafts.userId))
    .orderBy(desc(teamDrafts.updatedAt))
  const schoolNames = new Map((await db.select().from(schools)).map((row) => [row.id, row.name]))
  const text = q.toLowerCase()

  return rows.flatMap(({ data, ...row }) => {
    const draft = teamDraftSchema.safeParse(data)
    if (!draft.success) return []
    const { name, schoolId, players: squad } = draft.data
    if (school && schoolId !== school) return []
    if (text && ![name, row.leaderName, row.leaderEmail].some((value) => value.toLowerCase().includes(text))) return []
    return [
      {
        ...row,
        id: null,
        name,
        status: 'draft' as const,
        school: schoolNames.get(schoolId) ?? null,
        playerCount: squad.filter((player) => player.fullName.trim()).length,
      },
    ]
  })
}

export async function countByStatus(): Promise<Record<TeamStatus, number>> {
  const counts: Record<TeamStatus, number> = { draft: 0, submitted: 0, accepted: 0, waitlisted: 0, rejected: 0 }
  for (const row of await db.select({ status: teams.status, total: count() }).from(teams).groupBy(teams.status)) {
    counts[row.status] = row.total
  }
  counts.draft = await db.$count(teamDrafts)
  return counts
}

/** Everything about each team, one row per player. Drafts are not included. */
export async function listPlayersForExport(filters: Filters) {
  const ranking = sql<string[]>`(
    select array_agg(${clubs.name} order by ${teamClubPreferences.preferenceRank})
    from ${teamClubPreferences} join ${clubs} on ${clubs.id} = ${teamClubPreferences.clubId}
    where ${teamClubPreferences.teamId} = ${teams.id})`
  const playerSchools = alias(schools, 'player_schools')
  return db
    .select({
      teamId: teams.id,
      team: teams.name,
      status: teams.status,
      school: schools.name,
      leaderPhone: teams.leaderPhone,
      declarationAccepted: teams.declarationAccepted,
      submittedAt: teams.submittedAt,
      updatedAt: teams.updatedAt,
      playerCount: sql<number>`(count(*) over (partition by ${teams.id}))::int`,
      position: players.position,
      fullName: players.fullName,
      email: players.email,
      studentId: players.studentId,
      isLeader: players.isLeader,
      playerSchool: playerSchools.name,
      ranking,
    })
    .from(teams)
    .innerJoin(schools, eq(schools.id, teams.schoolId))
    .innerJoin(players, eq(players.teamId, teams.id))
    .leftJoin(schoolDomains, eq(schoolDomains.domain, sql`lower(split_part(${players.email}, '@', 2))`))
    .leftJoin(playerSchools, eq(playerSchools.id, schoolDomains.schoolId))
    .where(teamConditions(filters))
    .orderBy(asc(teams.submittedAt), asc(teams.id), asc(players.position))
}
