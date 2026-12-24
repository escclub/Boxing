import {
  boolean,
  check,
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

export const teamStatusEnum = pgEnum('team_status', [
  'draft',
  'submitted',
  'accepted',
  'waitlisted',
  'rejected',
])
export const studentCategoryEnum = pgEnum('student_category', ['ensia', 'external'])
export const allocationRunStatusEnum = pgEnum('allocation_run_status', [
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled',
])

export const managers = pgTable('managers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const teams = pgTable(
  'teams',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 40 }).notNull().unique(),
    leaderFullName: varchar('leader_full_name', { length: 100 }).notNull(),
    leaderPhone: varchar('leader_phone', { length: 32 }).notNull(),
    status: teamStatusEnum('status').default('draft').notNull(),
    confirmedForAllocation: boolean('confirmed_for_allocation').default(false).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    confirmedByManagerId: uuid('confirmed_by_manager_id').references(() => managers.id),
    declarationAccepted: boolean('declaration_accepted').default(false).notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('teams_name_lower_idx').on(sql`lower(${table.name})`),
    check('teams_leader_phone_check', sql`char_length(${table.leaderPhone}) between 7 and 32`),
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
    category: studentCategoryEnum('category').notNull(),
    ensiaEmail: varchar('ensia_email', { length: 255 }).unique(),
    institutionName: varchar('institution_name', { length: 150 }),
    studentCardKey: varchar('student_card_key', { length: 500 }).unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('players_student_id_lower_idx').on(sql`lower(${table.studentId})`),
    check(
      'players_category_fields_check',
      sql`(
        (${table.category} = 'ensia' AND ${table.ensiaEmail} IS NOT NULL AND ${table.institutionName} IS NULL AND ${table.studentCardKey} IS NULL)
        OR
        (${table.category} = 'external' AND ${table.ensiaEmail} IS NULL AND ${table.institutionName} IS NOT NULL AND ${table.studentCardKey} IS NOT NULL)
      )`,
    ),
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
  approvedByManagerId: uuid('approved_by_manager_id')
    .notNull()
    .references(() => managers.id),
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
