import { createHash } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/src/db'
import { rateLimits } from '@/src/db/schema'

/**
 * Submissions allowed per network. Everyone on the campus Wi-Fi can share one
 * address, so keep this well above what a single team leader needs.
 */
export const REGISTRATION_LIMIT = { max: 30, windowSeconds: 10 * 60 }

/** The hosting proxy must set these headers itself, otherwise a sender can fake them. */
function clientAddress(request: Request) {
  return (
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  )
}

/**
 * Counts this request and returns the seconds to wait when the limit is
 * exceeded, or null when the request may continue. The count lives in the
 * database so it holds across server instances.
 */
export async function secondsUntilAllowed(
  request: Request,
  action: string,
  { max, windowSeconds }: { max: number; windowSeconds: number },
): Promise<number | null> {
  const key = `${action}:${createHash('sha256').update(clientAddress(request)).digest('hex')}`
  const cutoff = sql`now() - make_interval(secs => ${windowSeconds})`
  const expired = sql`${rateLimits.windowStart} <= ${cutoff}`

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
      // Forget expired counters. Skipping locked rows keeps this from blocking other requests.
      await db.execute(sql`
        delete from ${rateLimits} where ${rateLimits.key} in (
          select ${rateLimits.key} from ${rateLimits} where ${expired} for update skip locked
        )`)
    }

    return row.count > max ? Math.max(1, windowSeconds - row.age) : null
  } catch (error) {
    // A broken counter must not stop real teams from registering.
    console.error('Rate limit check failed', error)
    return null
  }
}
