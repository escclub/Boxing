import 'server-only'
import { and, count, desc, eq, ilike, or } from 'drizzle-orm'
import { recordAudit, type Actor } from '@/lib/audit'
import { refuse, type Result } from '@/lib/result'
import type { Role } from '@/lib/session'
import { db } from '@/src/db'
import { sessions, teams, users } from '@/src/db/schema'

export const USERS_PER_PAGE = 50

export async function listUsers({ q, role, page }: { q: string; role: Role | ''; page: number }) {
  const text = `%${q.replace(/[\\%_]/g, '\\$&')}%`
  const where = and(
    role ? eq(users.role, role) : undefined,
    q ? or(ilike(users.name, text), ilike(users.displayName, text), ilike(users.email, text)) : undefined,
  )
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      displayName: users.displayName,
      email: users.email,
      emailVerified: users.emailVerified,
      role: users.role,
      blockedAt: users.blockedAt,
      createdAt: users.createdAt,
      teamId: teams.id,
      teamName: teams.name,
    })
    .from(users)
    .leftJoin(teams, eq(teams.ownerUserId, users.id))
    .where(where)
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(USERS_PER_PAGE)
    .offset((page - 1) * USERS_PER_PAGE)
  const [{ total }] = await db.select({ total: count() }).from(users).where(where)
  return { rows, total }
}

type UserRow = typeof users.$inferSelect

/** Locks every admin row, so two admins cannot remove each other at the same moment. */
async function changeUser(
  admin: Actor,
  userId: string,
  change: (user: UserRow) => {
    set: Partial<Pick<UserRow, 'role' | 'blockedAt' | 'emailVerified'>>
    action: 'user.role' | 'user.block' | 'user.unblock' | 'user.verify'
    before: Record<string, unknown>
    after: Record<string, unknown>
  } | null,
): Promise<Result> {
  return db.transaction(async (tx): Promise<Result> => {
    const admins = await tx
      .select({ id: users.id, blockedAt: users.blockedAt })
      .from(users)
      .where(eq(users.role, 'admin'))
      .orderBy(users.id)
      .for('update')
    // The person clicking may have lost the role since the page was opened.
    if (!admins.some((row) => row.id === admin.id && !row.blockedAt)) return refuse('not_allowed')

    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for('update')
    if (!user) return refuse('not_found')
    const result = change(user)
    if (!result) return { ok: true }
    const losesAdmin =
      user.role === 'admin' && ((result.set.role && result.set.role !== 'admin') || result.set.blockedAt)
    if (losesAdmin && user.id === admin.id) return refuse('own_account')

    await tx.update(users).set({ ...result.set, updatedAt: new Date() }).where(eq(users.id, userId))
    if (result.set.blockedAt) await tx.delete(sessions).where(eq(sessions.userId, userId))
    await recordAudit(tx, admin, {
      action: result.action,
      entityType: 'user',
      entityId: userId,
      entityLabel: user.name,
      before: result.before,
      after: result.after,
    })
    return { ok: true }
  })
}

export const setUserRole = (admin: Actor, userId: string, role: Role) =>
  changeUser(admin, userId, (user) =>
    user.role === role
      ? null
      : { set: { role }, action: 'user.role', before: { role: user.role }, after: { role } },
  )

export const setUserBlocked = (admin: Actor, userId: string, blocked: boolean) =>
  changeUser(admin, userId, (user) =>
    Boolean(user.blockedAt) === blocked
      ? null
      : {
          set: { blockedAt: blocked ? new Date() : null },
          action: blocked ? 'user.block' : 'user.unblock',
          before: { blocked: !blocked },
          after: { blocked },
        },
  )

/** For a student whose verification email never arrives. */
export const verifyUserByHand = (admin: Actor, userId: string) =>
  changeUser(admin, userId, (user) =>
    user.emailVerified
      ? null
      : {
          set: { emailVerified: true },
          action: 'user.verify',
          before: { emailVerified: false },
          after: { emailVerified: true },
        },
  )
