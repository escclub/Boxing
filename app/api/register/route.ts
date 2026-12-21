import { NextResponse } from 'next/server'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/src/db'
import { clubs, players, teamClubPreferences, teams } from '@/src/db/schema'
import { issuesToErrors, registrationSchema } from '@/lib/registration-schema'
import { isRegistrationOpen } from '@/lib/site-config'
import { getStudentCardKey, savePrivateFile } from '@/lib/private-file-storage'
import { deletePrivateFile } from '@/lib/private-file-storage-delete'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!isRegistrationOpen()) {
    return NextResponse.json(
      { ok: false, code: 'registration_closed', message: 'Registration is not open.' },
      { status: 403 },
    )
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ ok: false, code: 'invalid_request', message: 'Invalid registration form.' }, { status: 400 })
  }

  let body: unknown
  try {
    body = JSON.parse(String(form.get('application') ?? '{}'))
  } catch {
    return NextResponse.json({ ok: false, code: 'invalid_json', message: 'Invalid application data.' }, { status: 400 })
  }

  const parsed = registrationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: 'validation_failed', errors: issuesToErrors(parsed.error.issues) },
      { status: 422 },
    )
  }

  const value = parsed.data
  const externalIndexes = value.players
    .map((player, index) => (player.category === 'external' ? index : -1))
    .filter((index) => index >= 0)

  if (externalIndexes.length > 0 && !process.env.STUDENT_CARD_BUCKET) {
    // Local storage remains available for development, but production requires private object storage.
  }

  const uploadedKeys = new Map<number, string>()
  try {
    for (const index of externalIndexes) {
      const file = form.get(`studentCard-${index}`)
      if (!(file instanceof File)) {
        return NextResponse.json(
          { ok: false, code: 'validation_failed', errors: { [`players.${index}.studentCard`]: 'Upload the student card.' } },
          { status: 422 },
        )
      }
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
        return NextResponse.json(
          { ok: false, code: 'validation_failed', errors: { [`players.${index}.studentCard`]: 'Use a PDF, JPG, or PNG student card.' } },
          { status: 422 },
        )
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { ok: false, code: 'validation_failed', errors: { [`players.${index}.studentCard`]: 'The student card must be 5 MB or smaller.' } },
          { status: 422 },
        )
      }
      const key = getStudentCardKey(file.name)
      await savePrivateFile(key, file)
      uploadedKeys.set(index, key)
    }

    const teamId = await db.transaction(async (tx) => {
      const existingTeam = await tx.query.teams.findFirst({
        where: eq(teams.name, value.team.name),
      })
      if (existingTeam) {
        throw new RegistrationError('team_name_taken', 'This team name is already registered.', 409)
      }

      const studentIds = value.players.map((player) => player.studentId)
      const ensiaEmails = value.players
        .filter((player) => player.category === 'ensia')
        .map((player) => player.ensiaEmail)

      const existingStudents = await tx.query.players.findMany({
        where: inArray(players.studentId, studentIds),
      })
      if (existingStudents.length > 0) {
        throw new RegistrationError(
          'student_id_taken',
          `Student ID ${existingStudents[0].studentId} is already registered.`,
          409,
        )
      }

      if (ensiaEmails.length > 0) {
        const existingEmails = await tx.query.players.findMany({
          where: inArray(players.ensiaEmail, ensiaEmails),
        })
        if (existingEmails.length > 0) {
          throw new RegistrationError(
            'ensia_email_taken',
            `ENSIA email ${existingEmails[0].ensiaEmail} is already registered.`,
            409,
          )
        }
      }

      const clubRows = await tx.query.clubs.findMany({
        where: eq(clubs.available, true),
      })
      const clubBySlug = new Map(clubRows.map((club) => [club.slug, club]))
      if (clubBySlug.size !== 6 || value.ranking.some((slug) => !clubBySlug.has(slug))) {
        throw new RegistrationError('club_configuration', 'The six club preferences are not available.', 503)
      }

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
          studentCardKey: player.category === 'external' ? uploadedKeys.get(index) ?? null : null,
        })),
      )

      await tx.insert(teamClubPreferences).values(
        value.ranking.map((slug, index) => ({
          teamId: team.id,
          clubId: clubBySlug.get(slug)!.id,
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
    await Promise.all(Array.from(uploadedKeys.values()).map((key) => deletePrivateFile(key)))
    if (error instanceof RegistrationError) {
      return NextResponse.json(
        { ok: false, code: error.code, message: error.message, errors: error.errors },
        { status: error.status },
      )
    }
    console.error('Registration transaction failed', error)
    return NextResponse.json(
      { ok: false, code: 'registration_failed', message: 'The application could not be saved. Please try again.' },
      { status: 500 },
    )
  }
}

export async function GET(request: Request) {
  const teamId = new URL(request.url).searchParams.get('teamId')
  if (!teamId) {
    return NextResponse.json({ ok: false, code: 'missing_team_id', message: 'A teamId is required.' }, { status: 400 })
  }

  const team = await db.query.teams.findFirst({
    where: eq(teams.id, teamId),
    columns: { id: true, name: true, status: true, confirmedForAllocation: true, submittedAt: true },
  })
  if (!team) {
    return NextResponse.json({ ok: false, code: 'team_not_found', message: 'Team not found.' }, { status: 404 })
  }

  return NextResponse.json({ ok: true, team })
}

class RegistrationError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public errors?: Record<string, string>,
  ) {
    super(message)
  }
}
