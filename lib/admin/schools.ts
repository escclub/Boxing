import 'server-only'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { issuesToErrors } from '@/lib/account-schema'
import { changedFields, recordAudit, type Actor } from '@/lib/audit'
import { isStillReferenced, isUniqueViolation, refuse, type Result } from '@/lib/result'
import { readSchools, type School } from '@/lib/schools'
import { db } from '@/src/db'
import { schoolDomains, schools } from '@/src/db/schema'

const schoolSchema = z.object({
  name: z
    .string()
    .transform((name) => name.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(2, 'schoolName').max(150, 'tooLong')),
  domains: z
    .string()
    .max(2000, 'tooLong')
    .transform((text) => [
      ...new Set(
        text
          .toLowerCase()
          .split(/[\s,;]+/)
          .map((domain) => domain.replace(/^@/, ''))
          .filter(Boolean),
      ),
    ])
    .pipe(z.array(z.string().max(190, 'tooLong').regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/, 'domain')).min(1, 'domain')),
  teamSlots: z.coerce.number('teamSlots').int('teamSlots').min(1, 'teamSlots').max(6, 'teamSlots'),
  active: z.boolean(),
})

const snapshot = ({ name, domains, teamSlots, active }: Omit<School, 'id'>) => ({
  name,
  domains: [...domains].sort(),
  teamSlots,
  active,
})

/** Adds a school, or changes one when an id is given. */
export async function saveSchool(admin: Actor, id: string | null, raw: unknown): Promise<Result> {
  const parsed = schoolSchema.safeParse(raw)
  if (!parsed.success) {
    // A bad domain is reported as "domains.0"; the form has one field for all of them.
    const errors = Object.fromEntries(
      Object.entries(issuesToErrors(parsed.error.issues)).map(([key, code]) => [key.split('.')[0], code]),
    )
    return refuse('check_fields', errors)
  }
  const { domains, ...fields } = parsed.data

  const all = await readSchools()
  const taken = all.find((school) => school.id !== id && school.domains.some((domain) => domains.includes(domain)))
  if (taken) return refuse('domain_taken', { domains: 'domainTaken' })
  const sameName = (school: School) => school.name.toLowerCase() === fields.name.toLowerCase()
  if (all.some((school) => school.id !== id && sameName(school))) {
    return refuse('name_taken', { name: 'schoolNameTaken' })
  }

  try {
    return await db.transaction(async (tx): Promise<Result> => {
      let schoolId = id
      const before = all.find((school) => school.id === id)
      if (schoolId) {
        const updated = await tx.update(schools).set(fields).where(eq(schools.id, schoolId)).returning({ id: schools.id })
        if (updated.length === 0 || !before) return refuse('not_found')
        await tx.delete(schoolDomains).where(eq(schoolDomains.schoolId, schoolId))
      } else {
        ;[{ id: schoolId }] = await tx.insert(schools).values(fields).returning({ id: schools.id })
      }
      await tx.insert(schoolDomains).values(domains.map((domain) => ({ domain, schoolId: schoolId! })))

      const after = snapshot(parsed.data)
      const changes = before ? changedFields(snapshot(before), after) : { after }
      if (changes) {
        await recordAudit(tx, admin, {
          action: before ? 'school.update' : 'school.create',
          entityType: 'school',
          entityId: schoolId!,
          entityLabel: fields.name,
          ...changes,
        })
      }
      return { ok: true }
    })
  } catch (error) {
    if (isUniqueViolation(error)) return refuse('name_taken', { name: 'schoolNameTaken' })
    throw error
  }
}

export async function deleteSchool(admin: Actor, id: string): Promise<Result> {
  const before = (await readSchools()).find((school) => school.id === id)
  if (!before) return refuse('not_found')
  try {
    await db.transaction(async (tx) => {
      await tx.delete(schools).where(eq(schools.id, id))
      await recordAudit(tx, admin, {
        action: 'school.delete',
        entityType: 'school',
        entityId: id,
        entityLabel: before.name,
        before: snapshot(before),
      })
    })
    return { ok: true }
  } catch (error) {
    if (isStillReferenced(error)) return refuse('school_in_use')
    throw error
  }
}
