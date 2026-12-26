import 'server-only'
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import { issuesToErrors, type FieldErrors } from '@/lib/account-schema'
import { changedFields, recordAudit, type Actor } from '@/lib/audit'
import { registrationState } from '@/lib/registration-window'
import { isUniqueViolation, refuse, type Failure, type Result } from '@/lib/result'
import { activeSchools, readSchools } from '@/lib/schools'
import { readSettings } from '@/lib/settings'
import type { ClubId } from '@/lib/site-config'
import { db, type Executor, type Transaction } from '@/src/db'
import { clubs, players, schools, teamClubPreferences, teamDrafts, teams } from '@/src/db/schema'
import { checkTeam, teamDraftSchema, type TeamDraft, type TeamInput } from './schema'

export interface Leader extends Actor {
  email: string
}

export type TeamStatus = (typeof teams.$inferSelect)['status']

export interface TeamDetails {
  id: string
  name: string
  status: TeamStatus
  schoolId: string
  schoolName: string
  leaderPhone: string
  ownerUserId: string
  submittedAt: Date | null
  players: { fullName: string; email: string; studentId: string; isLeader: boolean }[]
  ranking: ClubId[]
}

/** Contains emails, IDs and the phone number: only for the team's leader and admins. */
export async function readTeam(
  by: { id: string } | { ownerUserId: string },
  executor: Executor = db,
): Promise<TeamDetails | null> {
  const [team] = await executor
    .select({
      id: teams.id,
      name: teams.name,
      status: teams.status,
      schoolId: teams.schoolId,
      schoolName: schools.name,
      leaderPhone: teams.leaderPhone,
      ownerUserId: teams.ownerUserId,
      submittedAt: teams.submittedAt,
    })
    .from(teams)
    .innerJoin(schools, eq(schools.id, teams.schoolId))
    .where('id' in by ? eq(teams.id, by.id) : eq(teams.ownerUserId, by.ownerUserId))
  if (!team) return null

  const squad = await executor
    .select({
      fullName: players.fullName,
      email: players.email,
      studentId: players.studentId,
      isLeader: players.isLeader,
    })
    .from(players)
    .where(eq(players.teamId, team.id))
    .orderBy(asc(players.position))
  const ranking = await executor
    .select({ slug: clubs.slug })
    .from(teamClubPreferences)
    .innerJoin(clubs, eq(clubs.id, teamClubPreferences.clubId))
    .where(eq(teamClubPreferences.teamId, team.id))
    .orderBy(asc(teamClubPreferences.preferenceRank))

  return { ...team, players: squad, ranking: ranking.map((row) => row.slug as ClubId) }
}

/** The saved team in the shape the form edits. */
export function toDraft({ name, schoolId, leaderPhone, players: squad, ranking }: TeamDetails): TeamDraft {
  return {
    name,
    schoolId,
    leaderPhone,
    players: squad.map(({ fullName, email, studentId }) => ({ fullName, email, studentId })),
    ranking,
    declaration: true,
    achievements: '',
  }
}

/** What the audit log stores about a team. */
export function teamSnapshot(team: TeamDetails) {
  return {
    name: team.name,
    status: team.status,
    school: team.schoolName,
    leaderPhone: team.leaderPhone,
    players: team.players.map((player) => `${player.fullName} | ${player.email} | ${player.studentId}`),
    ranking: team.ranking,
  }
}

export async function readDraft(userId: string): Promise<TeamDraft | null> {
  const row = await db.query.teamDrafts.findFirst({ where: eq(teamDrafts.userId, userId) })
  const parsed = teamDraftSchema.safeParse(row?.data)
  return parsed.success ? parsed.data : null
}

async function registrationIsOpen() {
  return registrationState(await readSettings()) === 'open'
}

/** The leader is always the signed-in account, whatever the browser sends. */
function withLeader(raw: unknown, leader: Leader): unknown {
  if (typeof raw !== 'object' || raw === null || !('players' in raw) || !Array.isArray(raw.players)) return raw
  const [first, ...rest] = raw.players
  return { ...raw, players: [{ ...first, fullName: leader.name, email: leader.email }, ...rest] }
}

async function parseTeam(
  raw: unknown,
  mixedSchools: boolean,
  saved?: TeamDetails,
): Promise<{ team: TeamInput } | Failure> {
  // A team keeps its own school even if that school was switched off later.
  const all = await readSchools()
  const schools = all.filter((school) => school.active || school.id === saved?.schoolId)
  const parsed = checkTeam(raw, { schools, mixedSchools, saved })
  return parsed.success ? { team: parsed.data } : refuse('check_fields', issuesToErrors(parsed.error.issues))
}

/** Marks every team name, student ID and email that another team already uses. */
async function findConflicts(team: TeamInput, exceptTeamId?: string): Promise<Failure | null> {
  const errors: FieldErrors = {}

  const sameName = await db.query.teams.findFirst({
    where: and(
      sql`lower(${teams.name}) = lower(${team.name})`,
      exceptTeamId ? ne(teams.id, exceptTeamId) : undefined,
    ),
    columns: { id: true },
  })
  if (sameName) errors.name = 'teamNameTaken'

  const taken = await db
    .select({ email: sql<string>`lower(${players.email})`, studentId: sql<string>`upper(${players.studentId})` })
    .from(players)
    .where(
      and(
        exceptTeamId ? ne(players.teamId, exceptTeamId) : undefined,
        sql`(${inArray(
          sql`lower(${players.email})`,
          team.players.map((player) => player.email),
        )} or ${inArray(
          sql`lower(${players.studentId})`,
          team.players.map((player) => player.studentId.toLowerCase()),
        )})`,
      ),
    )
  const emails = new Set(taken.map((player) => player.email))
  const ids = new Set(taken.map((player) => player.studentId))
  team.players.forEach((player, index) => {
    if (emails.has(player.email)) errors[`players.${index}.email`] = 'emailTaken'
    if (ids.has(player.studentId)) errors[`players.${index}.studentId`] = 'studentIdTaken'
  })

  return Object.keys(errors).length > 0 ? refuse('already_registered', errors) : null
}

async function writeSquad(tx: Transaction, teamId: string, team: TeamInput) {
  const clubRows = await tx.select({ id: clubs.id, slug: clubs.slug }).from(clubs)
  const clubIdBySlug = new Map(clubRows.map((club) => [club.slug, club.id]))

  await tx.delete(players).where(eq(players.teamId, teamId))
  await tx.insert(players).values(
    team.players.map((player, position) => ({ teamId, ...player, position, isLeader: position === 0 })),
  )
  await tx.delete(teamClubPreferences).where(eq(teamClubPreferences.teamId, teamId))
  await tx.insert(teamClubPreferences).values(
    team.ranking.map((slug, index) => ({
      teamId,
      clubId: clubIdBySlug.get(slug)!,
      preferenceRank: index + 1,
    })),
  )
}

/** Runs a save. If another team took a name, ID or email meanwhile, says which one. */
async function saving<T extends object>(
  team: TeamInput,
  exceptTeamId: string | undefined,
  save: () => Promise<Result<T>>,
): Promise<Result<T>> {
  const conflict = await findConflicts(team, exceptTeamId)
  if (conflict) return conflict
  try {
    return await save()
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    return (await findConflicts(team, exceptTeamId)) ?? refuse('failed')
  }
}

export async function saveDraft(leader: Leader, raw: unknown): Promise<Result> {
  const parsed = teamDraftSchema.safeParse(withLeader(raw, leader))
  if (!parsed.success) return refuse('check_fields')
  if (!(await registrationIsOpen())) return refuse('registration_closed')
  if (await readTeam({ ownerUserId: leader.id })) return refuse('already_has_team')

  await db
    .insert(teamDrafts)
    .values({ userId: leader.id, data: parsed.data })
    .onConflictDoUpdate({ target: teamDrafts.userId, set: { data: parsed.data, updatedAt: new Date() } })
  return { ok: true }
}

export async function submitTeam(leader: Leader, raw: unknown): Promise<Result<{ teamId: string }>> {
  const settings = await readSettings()
  if (registrationState(settings) !== 'open') return refuse('registration_closed')
  if (await readTeam({ ownerUserId: leader.id })) return refuse('already_has_team')
  const parsed = await parseTeam(withLeader(raw, leader), settings.mixedSchools)
  if ('ok' in parsed) return parsed
  const { team } = parsed

  const result = await saving(team, undefined, () =>
    db.transaction(async (tx) => {
      const [{ id: teamId }] = await tx
        .insert(teams)
        .values({
          name: team.name,
          ownerUserId: leader.id,
          schoolId: team.schoolId,
          leaderPhone: team.leaderPhone,
          status: 'submitted',
          declarationAccepted: true,
          submittedAt: new Date(),
        })
        .returning({ id: teams.id })
      await writeSquad(tx, teamId, team)
      await tx.delete(teamDrafts).where(eq(teamDrafts.userId, leader.id))
      const saved = await readTeam({ id: teamId }, tx)
      await recordAudit(tx, leader, {
        action: 'team.submit',
        entityType: 'team',
        entityId: teamId,
        entityLabel: team.name,
        after: teamSnapshot(saved!),
      })
      return { ok: true as const, teamId }
    }),
  )
  // After a double click, the "other team" in the way is this leader's own.
  if (!result.ok && (await readTeam({ ownerUserId: leader.id }))) return refuse('already_has_team')
  return result
}

/** Saves over an existing team and logs what changed. The caller has checked who may do this. */
async function overwriteTeam(actor: Actor, current: TeamDetails, team: TeamInput, reason?: string | null) {
  return saving(team, current.id, () =>
    db.transaction(async (tx): Promise<Result> => {
      const [locked] = await tx.select({ id: teams.id }).from(teams).where(eq(teams.id, current.id)).for('update')
      if (!locked) return refuse('not_found')
      const before = (await readTeam({ id: current.id }, tx))!
      await tx
        .update(teams)
        .set({ name: team.name, schoolId: team.schoolId, leaderPhone: team.leaderPhone, updatedAt: new Date() })
        .where(eq(teams.id, current.id))
      await writeSquad(tx, current.id, team)
      const after = (await readTeam({ id: current.id }, tx))!
      const changes = changedFields(teamSnapshot(before), teamSnapshot(after))
      if (changes) {
        await recordAudit(tx, actor, {
          action: 'team.update',
          entityType: 'team',
          entityId: current.id,
          entityLabel: after.name,
          ...changes,
          reason,
        })
      }
      return { ok: true }
    }),
  )
}

/** A leader may change their own team until the deadline, unless it was rejected. */
export async function updateOwnTeam(leader: Leader, raw: unknown): Promise<Result> {
  const current = await readTeam({ ownerUserId: leader.id })
  if (!current) return refuse('not_found')
  const settings = await readSettings()
  if (registrationState(settings) !== 'open') return refuse('registration_closed')
  if (current.status === 'rejected') return refuse('team_locked')
  // An admin may have corrected the leader's own entry, so keep that instead of the account's.
  const [me] = current.players
  const input = withLeader(raw, { ...leader, name: me.fullName, email: me.email })
  const parsed = await parseTeam(input, settings.mixedSchools, current)
  return 'ok' in parsed ? parsed : overwriteTeam(leader, current, parsed.team)
}

/** An admin may change any team at any time, and may always mix schools. */
export async function updateTeamAsAdmin(
  admin: Actor,
  teamId: string,
  raw: unknown,
  reason?: string | null,
): Promise<Result> {
  const current = await readTeam({ id: teamId })
  if (!current) return refuse('not_found')
  const input = typeof raw === 'object' && raw !== null ? { ...raw, declaration: true } : raw
  const parsed = await parseTeam(input, true, current)
  return 'ok' in parsed ? parsed : overwriteTeam(admin, current, parsed.team, reason)
}

export async function deleteTeam(
  admin: Actor,
  teamId: string,
  confirmName: string,
  reason?: string | null,
): Promise<Result> {
  return db.transaction(async (tx): Promise<Result> => {
    await tx.select({ id: teams.id }).from(teams).where(eq(teams.id, teamId)).for('update')
    const team = await readTeam({ id: teamId }, tx)
    if (!team) return refuse('not_found')
    if (confirmName.trim() !== team.name) return refuse('confirm_name')
    await tx.delete(teams).where(eq(teams.id, teamId))
    await recordAudit(tx, admin, {
      action: 'team.delete',
      entityType: 'team',
      entityId: teamId,
      entityLabel: team.name,
      before: teamSnapshot(team),
      reason,
    })
    return { ok: true }
  })
}

export async function activeSchoolOptions(keepSchoolId?: string) {
  const all = await readSchools()
  const allowed = keepSchoolId
    ? all.filter((school) => school.active || school.id === keepSchoolId)
    : activeSchools(all)
  return allowed.map(({ id, name, domains }) => ({ id, name, domains }))
}
