import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

const createdAt = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()

export const userRoleEnum = pgEnum('user_role', ['participant', 'annotator', 'admin'])

export const teamStatusEnum = pgEnum('team_status', [
  'draft',
  'submitted',
  'accepted',
  'waitlisted',
  'rejected',
])
export const allocationRunStatusEnum = pgEnum('allocation_run_status', [
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled',
])

/** Accounts. The first four tables are read and written by Better Auth (lib/auth.ts). */
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  /** Shown on leaderboards instead of the full name. */
  displayName: varchar('display_name', { length: 30 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  /** Only an admin can change a role. A team leader is a participant who owns a team. */
  role: userRoleEnum('role').default('participant').notNull(),
  /** Set while an admin blocks the account. */
  blockedAt: timestamp('blocked_at', { withTimezone: true }),
  /** Language used for emails. */
  locale: varchar('locale', { length: 5 }).default('en').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
)

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    /** Hashed with scrypt by Better Auth. */
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('accounts_user_id_idx').on(table.userId)],
)

export const verifications = pgTable(
  'verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('verifications_identifier_idx').on(table.identifier)],
)

export const schools = pgTable(
  'schools',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull().unique(),
    /** Teams this school may have under allocation option A: 1, or 2 for the AI school. */
    teamSlots: integer('team_slots').default(1).notNull(),
    /** Inactive schools stay on existing teams but cannot be used for new accounts or teams. */
    active: boolean('active').default(true).notNull(),
    createdAt: createdAt(),
  },
  (table) => [check('schools_team_slots_check', sql`${table.teamSlots} between 1 and 6`)],
)

export const schoolDomains = pgTable('school_domains', {
  /** Lower case, without the @. */
  domain: varchar('domain', { length: 190 }).primaryKey(),
  schoolId: uuid('school_id')
    .notNull()
    .references(() => schools.id, { onDelete: 'cascade' }),
})

/** Values an admin can change without a redeploy. See lib/settings.ts for the keys. */
export const settings = pgTable('settings', {
  key: varchar('key', { length: 60 }).primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: updatedAt(),
  updatedByUserId: uuid('updated_by_user_id').references(() => users.id, { onDelete: 'set null' }),
})

/** Who changed what, and when. Rows are only ever added. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    at: timestamp('at', { withTimezone: true }).defaultNow().notNull(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    /** Kept so the entry still makes sense if the account goes away. */
    actorName: varchar('actor_name', { length: 100 }).notNull(),
    action: varchar('action', { length: 60 }).notNull(),
    entityType: varchar('entity_type', { length: 40 }).notNull(),
    entityId: varchar('entity_id', { length: 100 }),
    entityLabel: varchar('entity_label', { length: 200 }),
    before: jsonb('before'),
    after: jsonb('after'),
    reason: text('reason'),
  },
  (table) => [index('audit_log_at_idx').on(table.at)],
)

/**
 * A leader's unfinished form. Kept apart from `teams` so a draft never reserves
 * a team name, student ID or email that another team wants to submit.
 */
export const teamDrafts = pgTable('team_drafts', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  data: jsonb('data').notNull(),
  updatedAt: updatedAt(),
})

export const teams = pgTable(
  'teams',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 40 }).notNull().unique(),
    /** The leader's account. One team per leader. */
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'restrict' }),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => schools.id, { onDelete: 'restrict' }),
    leaderPhone: varchar('leader_phone', { length: 32 }).notNull(),
    achievements: text('achievements').default('').notNull(),
    status: teamStatusEnum('status').default('submitted').notNull(),
    confirmedForAllocation: boolean('confirmed_for_allocation').default(false).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    confirmedByUserId: uuid('confirmed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    declarationAccepted: boolean('declaration_accepted').default(false).notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('teams_name_lower_idx').on(sql`lower(${table.name})`),
    check('teams_leader_phone_check', sql`char_length(${table.leaderPhone}) between 7 and 32`),
    check('teams_achievements_check', sql`char_length(${table.achievements}) <= 1000`),
  ],
)

export const players = pgTable(
  'players',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    fullName: varchar('full_name', { length: 100 }).notNull(),
    studentId: varchar('student_id', { length: 32 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull(),
    isLeader: boolean('is_leader').default(false).notNull(),
    /** Order in the squad. The leader is 0. */
    position: integer('position').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('players_student_id_lower_idx').on(sql`lower(${table.studentId})`),
    uniqueIndex('players_email_lower_idx').on(sql`lower(${table.email})`),
    uniqueIndex('players_team_position_idx').on(table.teamId, table.position),
  ],
)

export const clubs = pgTable(
  'clubs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 40 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    description: text('description'),
    available: boolean('available').default(true).notNull(),
  },
)

export const teamClubPreferences = pgTable(
  'team_club_preferences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'restrict' }),
    preferenceRank: integer('preference_rank').notNull(),
  },
  (table) => [
    uniqueIndex('team_club_preferences_team_club_idx').on(table.teamId, table.clubId),
    uniqueIndex('team_club_preferences_team_rank_idx').on(table.teamId, table.preferenceRank),
    check('team_club_preferences_rank_check', sql`${table.preferenceRank} between 1 and 6`),
  ],
)

/** Short-lived request counters. Keys are hashes, so no IP address is stored. */
export const rateLimits = pgTable('rate_limits', {
  key: varchar('key', { length: 100 }).primaryKey(),
  count: integer('count').notNull(),
  windowStart: timestamp('window_start', { withTimezone: true }).defaultNow().notNull(),
})

export const allocationRuns = pgTable('allocation_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  status: allocationRunStatusEnum('status').default('pending').notNull(),
  solverName: varchar('solver_name', { length: 100 }),
  solverVersion: varchar('solver_version', { length: 100 }),
  objectiveValue: integer('objective_value'),
  metadata: jsonb('metadata'),
  error: text('error'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
})

export const recommendedAssignments = pgTable(
  'recommended_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    allocationRunId: uuid('allocation_run_id')
      .notNull()
      .references(() => allocationRuns.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'restrict' }),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'restrict' }),
    assignedPreferenceRank: integer('assigned_preference_rank').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('recommended_assignments_run_team_idx').on(table.allocationRunId, table.teamId),
    uniqueIndex('recommended_assignments_run_club_idx').on(table.allocationRunId, table.clubId),
  ],
)

export const finalAllocations = pgTable('final_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  recommendationRunId: uuid('recommendation_run_id').references(() => allocationRuns.id),
  approvedByUserId: uuid('approved_by_user_id')
    .notNull()
    .references(() => users.id),
  wasManuallyModified: boolean('was_manually_modified').default(false).notNull(),
  approvedAt: timestamp('approved_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const finalAssignments = pgTable(
  'final_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    finalAllocationId: uuid('final_allocation_id')
      .notNull()
      .references(() => finalAllocations.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'restrict' }),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'restrict' }),
    manuallyChanged: boolean('manually_changed').default(false).notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('final_assignments_allocation_team_idx').on(table.finalAllocationId, table.teamId),
    uniqueIndex('final_assignments_allocation_club_idx').on(table.finalAllocationId, table.clubId),
  ],
)
