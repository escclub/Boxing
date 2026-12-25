import type { FieldErrors } from '@/lib/account-schema'

/** Reasons an action can refuse. Each one has a text in the `results` messages. */
export type FailureCode =
  | 'signed_out'
  | 'not_allowed'
  | 'check_fields'
  | 'registration_closed'
  | 'already_has_team'
  | 'already_registered'
  | 'team_locked'
  | 'not_found'
  | 'too_many_attempts'
  | 'own_account'
  | 'school_in_use'
  | 'domain_taken'
  | 'name_taken'
  | 'window_order'
  | 'confirm_name'
  | 'failed'

export type Failure = { ok: false; code: FailureCode; errors?: FieldErrors }
export type Result<T extends object = object> = ({ ok: true } & T) | Failure

export const refuse = (code: FailureCode, errors?: FieldErrors): Failure => ({ ok: false, code, errors })

/** Drizzle wraps the database error in `cause`. */
function postgresCode(error: unknown) {
  const cause = error instanceof Error && error.cause ? error.cause : error
  return typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined
}

export const isUniqueViolation = (error: unknown) => postgresCode(error) === '23505'

/** The row is still used somewhere else. Postgres 18 reports 23001 where older versions report 23503. */
export const isStillReferenced = (error: unknown) => ['23503', '23001'].includes(postgresCode(error) as string)
