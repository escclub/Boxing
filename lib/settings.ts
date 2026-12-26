import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { z } from 'zod'
import { event } from '@/lib/site-config'
import { db, type Executor } from '@/src/db'
import { settings } from '@/src/db/schema'

const isoDate = z.iso.datetime().nullable()

export const settingsSchema = z.object({
  leagueName: z.string().trim().min(2).max(60),
  registrationOpensAt: isoDate,
  registrationClosesAt: isoDate,
  /** Whether one team may have players from several schools. */
  mixedSchools: z.boolean(),
})

export type Settings = z.infer<typeof settingsSchema>

const DEFAULTS: Settings = {
  leagueName: event.title,
  registrationOpensAt: null,
  registrationClosesAt: null,
  mixedSchools: true,
}


export const SETTINGS_TAG = 'settings'

/** Straight from the database. Use this wherever a rule is enforced. */
export async function readSettings(executor: Executor = db): Promise<Settings> {
  const rows = await executor.select({ key: settings.key, value: settings.value }).from(settings)
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]))
  const parsed = settingsSchema.safeParse({ ...DEFAULTS, ...stored })
  if (parsed.success) return parsed.data
  console.error('Stored settings are not valid, using the defaults', parsed.error.issues)
  return DEFAULTS
}

/** For display. An admin's change shows at once; edits made directly in the database within a minute. */
export const getSettings = cache(
  unstable_cache(() => readSettings(), ['settings'], { tags: [SETTINGS_TAG], revalidate: 60 }),
)
