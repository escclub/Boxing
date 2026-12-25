import { isDeepStrictEqual } from 'node:util'
import type { Executor } from '@/src/db'
import { auditLog } from '@/src/db/schema'

export interface Actor {
  id: string
  name: string
}

type Snapshot = Record<string, unknown>

export type AuditAction =
  | 'team.submit'
  | 'team.update'
  | 'team.delete'
  | 'user.role'
  | 'user.block'
  | 'user.unblock'
  | 'user.verify'
  | 'school.create'
  | 'school.update'
  | 'school.delete'
  | 'settings.update'
  | 'export.teams'
  | 'export.emails'

interface AuditEntry {
  action: AuditAction
  entityType: 'team' | 'user' | 'school' | 'settings' | 'export'
  entityId?: string
  entityLabel?: string
  before?: Snapshot | null
  after?: Snapshot | null
  reason?: string | null
}

/** Keeps only what changed, or null when nothing did. */
export function changedFields(before: Snapshot, after: Snapshot) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => !isDeepStrictEqual(before[key], after[key]),
  )
  if (keys.length === 0) return null
  const pick = (source: Snapshot) => Object.fromEntries(keys.map((key) => [key, source[key] ?? null]))
  return { before: pick(before), after: pick(after) }
}

/** Call it in the same transaction as the change, so neither is saved without the other. */
export async function recordAudit(executor: Executor, actor: Actor, entry: AuditEntry) {
  await executor.insert(auditLog).values({
    actorUserId: actor.id,
    actorName: actor.name,
    ...entry,
    reason: entry.reason?.trim() || null,
  })
}
