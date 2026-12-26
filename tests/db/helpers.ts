import { sql } from 'drizzle-orm'
import { saveSettings } from '@/lib/admin/settings'
import { clubIds } from '@/lib/site-config'
import { isoToAlgiersInput } from '@/lib/time'
import type { TeamDraft } from '@/lib/teams/schema'
import { db } from '@/src/db'
import { schoolDomains, schools, users } from '@/src/db/schema'
import { assertLocalDatabase } from '../../scripts/postgres.mjs'

assertLocalDatabase(process.env.DATABASE_URL!)

export const DAY = 24 * 60 * 60 * 1000

let counter = 0

export async function addUser(role: 'participant' | 'annotator' | 'admin' = 'participant') {
  const number = ++counter
  const [user] = await db
    .insert(users)
    .values({
      name: `User ${number}`,
      displayName: `user${number}`,
      email: `user${number}@ensia.edu.dz`,
      emailVerified: true,
      role,
    })
    .returning()
  return user
}

/** Empties everything except the clubs and returns a school and an admin. */
export async function reset() {
  await db.execute(sql`truncate users, teams, schools, settings, audit_log, rate_limits restart identity cascade`)
  const [school] = await db.insert(schools).values({ name: 'ENSIA', teamSlots: 2 }).returning()
  await db.insert(schoolDomains).values({ domain: 'ensia.edu.dz', schoolId: school.id })
  const admin = await addUser('admin')
  return { school, admin }
}

export async function setWindow(
  admin: { id: string; name: string },
  opens: number | null,
  closes: number | null,
  mixedSchools = true,
) {
  const input = (offset: number | null) =>
    offset === null ? '' : isoToAlgiersInput(new Date(Date.now() + offset).toISOString())
  const result = await saveSettings(admin, {
    leagueName: 'Test League',
    registrationOpensAt: input(opens),
    registrationClosesAt: input(closes),
    mixedSchools,
  })
  if (!result.ok) throw new Error(JSON.stringify(result))
}

/** A valid submission. `tag` keeps names, emails and IDs apart between teams. */
export function team(tag: string, schoolId: string, size = 6): TeamDraft {
  return {
    name: `Team ${tag}`,
    schoolId,
    leaderPhone: '0550 12 34 56',
    players: Array.from({ length: size }, (_, index) => ({
      fullName: `Player ${tag} ${index}`,
      email: `${tag}.${index}@ensia.edu.dz`.toLowerCase(),
      studentId: `${tag}-00${index}`,
    })),
    ranking: [...clubIds],
    declaration: true,
    achievements: '',
  }
}
