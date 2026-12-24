import { NextResponse } from 'next/server'
import { eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/src/db'
import { clubs, players, teamClubPreferences, teams } from '@/src/db/schema'
import { issuesToErrors, registrationSchema } from '@/lib/registration-schema'
import { isRegistrationOpen } from '@/lib/site-config'
import { getStudentCardKey, savePrivateFile } from '@/lib/private-file-storage'
import { deletePrivateFile } from '@/lib/private-file-storage-delete'
import { REGISTRATION_LIMIT, secondsUntilAllowed } from '@/lib/rate-limit'
import { checkStudentCard, type StudentCardType } from '@/lib/student-card'

export const dynamic = 'force-dynamic'

type Registration = z.output<typeof registrationSchema>

function refuse(status: number, code: string, message: string, errors?: Record<string, string>) {
  return NextResponse.json({ ok: false, code, message, errors }, { status })
}

export async function POST(request: Request) {
  if (!isRegistrationOpen()) {
    return refuse(403, 'registration_closed', 'Registration is not open.')
  }

  const retryAfter = await secondsUntilAllowed(request, 'register', REGISTRATION_LIMIT)
  if (retryAfter !== null) {
    const response = refuse(
      429,
      'too_many_attempts',
      `Too many attempts from this network. Try again in ${Math.ceil(retryAfter / 60)} min.`,
    )
    response.headers.set('Retry-After', String(retryAfter))
    return response
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return refuse(400, 'invalid_request', 'Invalid registration form.')
  }

  let body: unknown
  try {
    body = JSON.parse(String(form.get('application') ?? '{}'))
  } catch {
    return refuse(400, 'invalid_json', 'Invalid application data.')
  }

  const parsed = registrationSchema.safeParse(body)
  if (!parsed.success) {
    return refuse(
      422,
      'validation_failed',
      'Please check the highlighted fields.',
      issuesToErrors(parsed.error.issues),
    )
  }
  const value = parsed.data

  // Check every card before saving any, so a refused application stores nothing.
  const cards = new Map<number, { file: File; type: StudentCardType }>()
  const cardErrors: Record<string, string> = {}
  for (const [index, player] of value.players.entries()) {
    if (player.category !== 'external') continue
    const card = await checkStudentCard(form.get(`studentCard-${index}`))
    if (card.ok) cards.set(index, card)
    else cardErrors[`players.${index}.studentCard`] = card.error
  }
  if (Object.keys(cardErrors).length > 0) {
    return refuse(422, 'validation_failed', 'Please check the highlighted fields.', cardErrors)
  }

  const cardKeys = new Map<number, string>()
  try {
    const conflict = await findConflict(value)
    if (conflict) return conflict

    const clubRows = await db.query.clubs.findMany({ where: eq(clubs.available, true) })
    const clubIdBySlug = new Map(clubRows.map((club) => [club.slug, club.id]))
    if (clubIdBySlug.size !== 6 || value.ranking.some((slug) => !clubIdBySlug.has(slug))) {
      return refuse(503, 'club_configuration', 'The six club preferences are not available.')
    }

    for (const [index, { file, type }] of cards) {
      const key = getStudentCardKey(type.extension)
      cardKeys.set(index, key)
      await savePrivateFile(key, file, type.contentType)
    }

    const teamId = await db.transaction(async (tx) => {
      const [team] = await tx
        .insert(teams)
        .values({
          name: value.team.name,
          leaderFullName: value.leader.fullName,
          leaderPhone: value.team.leaderPhone,
          status: 'submitted',
          declarationAccepted: true,
          submittedAt: new Date(),
        })
        .returning({ id: teams.id })

      await tx.insert(players).values(
        value.players.map((player, index) => ({
          teamId: team.id,
          fullName: player.fullName,
          studentId: player.studentId,
          category: player.category,
          ensiaEmail: player.category === 'ensia' ? player.ensiaEmail : null,
          institutionName: player.category === 'external' ? player.institutionName : null,
          studentCardKey: cardKeys.get(index) ?? null,
        })),
      )

      await tx.insert(teamClubPreferences).values(
        value.ranking.map((slug, index) => ({
          teamId: team.id,
          clubId: clubIdBySlug.get(slug)!,
          preferenceRank: index + 1,
        })),
      )

      return team.id
    })

    return NextResponse.json(
      { ok: true, teamId, status: 'submitted', message: 'Your team application was submitted successfully.' },
      { status: 201 },
    )
  } catch (error) {
    await Promise.allSettled(Array.from(cardKeys.values(), (key) => deletePrivateFile(key)))

    if (isUniqueViolation(error)) {
      // Another team saved the same name, ID or email after our check. It is stored now, so look again.
      const conflict = await findConflict(value).catch(() => null)
      return conflict ?? refuse(409, 'already_registered', 'This team or one of its players is already registered.')
    }

    console.error('Registration failed', error)
    return refuse(500, 'registration_failed', 'The application could not be saved. Please try again.')
  }
}

/** Finds a team name, student ID or email that another team already uses. */
async function findConflict(value: Registration) {
  const sameName = await db.query.teams.findFirst({
    where: sql`lower(${teams.name}) = lower(${value.team.name})`,
    columns: { id: true },
  })
  if (sameName) {
    const message = 'This team name is already registered.'
    return refuse(409, 'team_name_taken', message, { 'team.name': message })
  }

  const takenIds = await db.query.players.findMany({
    where: inArray(
      sql`lower(${players.studentId})`,
      value.players.map((player) => player.studentId.toLowerCase()),
    ),
    columns: { studentId: true },
  })
  if (takenIds.length > 0) {
    const taken = new Set(takenIds.map((player) => player.studentId.toLowerCase()))
    const errors: Record<string, string> = {}
    value.players.forEach((player, index) => {
      if (taken.has(player.studentId.toLowerCase())) {
        errors[`players.${index}.studentId`] = 'This student is already registered in a team.'
      }
    })
    return refuse(409, 'student_id_taken', `Student ID ${takenIds[0].studentId} is already registered.`, errors)
  }

  const emails = value.players.flatMap((player) => (player.category === 'ensia' ? [player.ensiaEmail] : []))
  if (emails.length > 0) {
    const takenEmails = await db.query.players.findMany({
      where: inArray(players.ensiaEmail, emails),
      columns: { ensiaEmail: true },
    })
    if (takenEmails.length > 0) {
      const taken = new Set(takenEmails.map((player) => player.ensiaEmail))
      const errors: Record<string, string> = {}
      value.players.forEach((player, index) => {
        if (player.category === 'ensia' && taken.has(player.ensiaEmail)) {
          errors[`players.${index}.ensiaEmail`] = 'This email is already registered in a team.'
        }
      })
      return refuse(409, 'ensia_email_taken', `ENSIA email ${takenEmails[0].ensiaEmail} is already registered.`, errors)
    }
  }

  return null
}

/** Postgres error 23505. Drizzle wraps the database error in `cause`. */
function isUniqueViolation(error: unknown) {
  const cause = error instanceof Error && error.cause ? error.cause : error
  return typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === '23505'
}

export async function GET(request: Request) {
  const teamId = new URL(request.url).searchParams.get('teamId')
  if (!teamId) {
    return refuse(400, 'missing_team_id', 'A teamId is required.')
  }
  if (!z.uuid().safeParse(teamId).success) {
    return refuse(404, 'team_not_found', 'Team not found.')
  }

  const team = await db.query.teams.findFirst({
    where: eq(teams.id, teamId),
    columns: { id: true, name: true, status: true, confirmedForAllocation: true, submittedAt: true },
  })
  if (!team) {
    return refuse(404, 'team_not_found', 'Team not found.')
  }

  return NextResponse.json({ ok: true, team })
}
