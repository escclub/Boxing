import 'server-only'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { issuesToErrors } from '@/lib/account-schema'
import { changedFields, recordAudit, type Actor } from '@/lib/audit'
import { refuse, type Result } from '@/lib/result'
import { readSettings, type Settings } from '@/lib/settings'
import { algiersInputToIso } from '@/lib/time'
import { db } from '@/src/db'
import { settings } from '@/src/db/schema'

const dateInput = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?)?$/, 'date')
  .transform(algiersInputToIso)

const formSchema = z.object({
  leagueName: z
    .string()
    .transform((name) => name.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(2, 'leagueName').max(60, 'tooLong')),
  registrationOpensAt: dateInput,
  registrationClosesAt: dateInput,
  mixedSchools: z.boolean(),
})

export async function saveSettings(admin: Actor, raw: unknown): Promise<Result> {
  const parsed = formSchema.safeParse(raw)
  if (!parsed.success) return refuse('check_fields', issuesToErrors(parsed.error.issues))
  const next: Settings = parsed.data
  if (
    next.registrationClosesAt &&
    (!next.registrationOpensAt || next.registrationClosesAt <= next.registrationOpensAt)
  ) {
    return refuse('window_order', { registrationClosesAt: 'windowOrder' })
  }

  await db.transaction(async (tx) => {
    const changes = changedFields(await readSettings(tx), next)
    if (!changes) return
    for (const key of Object.keys(changes.after) as (keyof Settings)[]) {
      // A plain null would mean "no value" to the database instead of the stored value null.
      const value = { value: next[key] ?? sql`'null'::jsonb`, updatedAt: new Date(), updatedByUserId: admin.id }
      await tx
        .insert(settings)
        .values({ key, ...value })
        .onConflictDoUpdate({ target: settings.key, set: value })
    }
    await recordAudit(tx, admin, { action: 'settings.update', entityType: 'settings', ...changes })
  })
  return { ok: true }
}
