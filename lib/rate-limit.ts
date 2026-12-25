import { createHash } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/src/db'
import { rateLimits } from '@/src/db/schema'

export interface Limit {
  max: number
  windowSeconds: number
}

/** The hosting proxy must set these headers itself, otherwise a sender can fake them. */
export function clientAddress(headers: Headers) {
  return (
    headers.get('x-real-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  )
}

/**
 * Counts one attempt by `subject` (an account, an email or a network) and
 * returns the seconds to wait when the limit is exceeded, or null when it may
 * continue. The count lives in the database so it holds across server instances.
 */
export async function secondsUntilAllowed(
  action: string,
  subject: string,
  { max, windowSeconds }: Limit,
): Promise<number | null> {
  const key = `${action}:${createHash('sha256').update(subject).digest('hex').slice(0, 40)}`
  const expired = sql`${rateLimits.windowStart} <= now() - make_interval(secs => ${windowSeconds})`

  try {
    const [row] = await db
      .insert(rateLimits)
      .values({ key, count: 1 })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
          windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
        },
      })
      .returning({
        count: rateLimits.count,
        age: sql<number>`extract(epoch from now() - ${rateLimits.windowStart})::int`,
      })

    if (row.count === 1) {
      // Forget old counters; no window is longer than a day. Skipping locked rows
      // keeps this from blocking other requests.
      await db.execute(sql`
        delete from ${rateLimits} where ${rateLimits.key} in (
          select ${rateLimits.key} from ${rateLimits}
          where ${rateLimits.windowStart} < now() - interval '1 day' for update skip locked
        )`)
    }

    return row.count > max ? Math.max(1, windowSeconds - row.age) : null
  } catch (error) {
    // A broken counter must not lock everyone out.
    console.error('Rate limit check failed', error)
    return null
  }
}
