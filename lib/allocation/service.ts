import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/src/db'
import {
  allocationRuns,
  clubs,
  finalAllocations,
  finalAssignments,
  recommendedAssignments,
  teamClubPreferences,
  teams,
  users,
} from '@/src/db/schema'
import type {
  TimefoldAllocationInput,
  TimefoldAllocationOutput,
} from './contracts'

export async function getTimefoldAllocationInput(): Promise<TimefoldAllocationInput> {
  const confirmedTeams = await db.query.teams.findMany({
    where: (teamsTable, { and, eq }) =>
      and(eq(teamsTable.confirmedForAllocation, true), eq(teamsTable.status, 'accepted')),
  })

  if (confirmedTeams.length !== 6) {
    throw new Error('Allocation requires exactly six confirmed accepted teams.')
  }

  const teamIds = confirmedTeams.map((team) => team.id)
  const preferences = await db.query.teamClubPreferences.findMany({
    where: inArray(teamClubPreferences.teamId, teamIds),
  })

  const teamsWithPreferences = teamIds.map((teamId) => ({
    teamId,
    rankedClubIds: preferences
      .filter((preference) => preference.teamId === teamId)
      .sort((left, right) => left.preferenceRank - right.preferenceRank)
      .map((preference) => ({
        clubId: preference.clubId,
        rank: preference.preferenceRank,
      })),
  }))

  if (
    teamsWithPreferences.some(
      (team) =>
        team.rankedClubIds.length !== 6 ||
        new Set(team.rankedClubIds.map((preference) => preference.clubId)).size !== 6 ||
        new Set(team.rankedClubIds.map((preference) => preference.rank)).size !== 6,
    )
  ) {
    throw new Error('Each confirmed team must have exactly six valid club preferences.')
  }

  return {
    objective: 'minimize_total_preference_rank',
    teams: teamsWithPreferences,
  }
}

export async function persistRecommendation(output: TimefoldAllocationOutput) {
  if (output.assignments.length !== 6) {
    throw new Error('A recommendation must contain exactly six assignments.')
  }

  return db.transaction(async (tx) => {
    const allocationInput = await getTimefoldAllocationInput()
    const confirmedTeamIds = new Set(allocationInput.teams.map((team) => team.teamId))
    const clubIds = await tx.query.clubs.findMany({ columns: { id: true } })
    const validClubIds = new Set(clubIds.map((club) => club.id))

    if (
      new Set(output.assignments.map((assignment) => assignment.teamId)).size !== 6 ||
      new Set(output.assignments.map((assignment) => assignment.clubId)).size !== 6 ||
      output.assignments.some(
        (assignment) =>
          !confirmedTeamIds.has(assignment.teamId) ||
          !validClubIds.has(assignment.clubId),
      )
    ) {
      throw new Error('The recommendation must use six confirmed teams and six clubs once each.')
    }

    const [run] = await tx
      .insert(allocationRuns)
      .values({
        status: 'completed',
        objectiveValue: output.objectiveValue,
        completedAt: new Date(),
      })
      .returning({ id: allocationRuns.id })

    await tx.insert(recommendedAssignments).values(
      output.assignments.map((assignment) => ({
        allocationRunId: run.id,
        teamId: assignment.teamId,
        clubId: assignment.clubId,
        assignedPreferenceRank: assignment.assignedPreferenceRank,
      })),
    )

    return run.id
  })
}

export async function approveFinalAllocation(params: {
  adminId: string
  recommendationRunId?: string
  assignments: Array<{ teamId: string; clubId: string; manuallyChanged?: boolean }>
}) {
  if (params.assignments.length !== 6) {
    throw new Error('A final allocation must contain exactly six assignments.')
  }

  return db.transaction(async (tx) => {
    const admin = await tx.query.users.findFirst({
      where: and(eq(users.id, params.adminId), eq(users.role, 'admin')),
    })
    if (!admin) throw new Error('Admin not found.')

    const allocationInput = await getTimefoldAllocationInput()
    const confirmedTeamIds = new Set(allocationInput.teams.map((team) => team.teamId))
    const availableClubIds = await tx.query.clubs.findMany({
      where: eq(clubs.available, true),
      columns: { id: true },
    })
    const validClubIds = new Set(availableClubIds.map((club) => club.id))

    if (
      new Set(params.assignments.map((assignment) => assignment.teamId)).size !== 6 ||
      new Set(params.assignments.map((assignment) => assignment.clubId)).size !== 6 ||
      params.assignments.some(
        (assignment) =>
          !confirmedTeamIds.has(assignment.teamId) ||
          !validClubIds.has(assignment.clubId),
      )
    ) {
      throw new Error('The final allocation must use six confirmed teams and six clubs once each.')
    }

    const [allocation] = await tx
      .insert(finalAllocations)
      .values({
        recommendationRunId: params.recommendationRunId ?? null,
        approvedByUserId: params.adminId,
        wasManuallyModified: params.assignments.some((assignment) => assignment.manuallyChanged),
      })
      .returning({ id: finalAllocations.id })

    await tx.insert(finalAssignments).values(
      params.assignments.map((assignment) => ({
        finalAllocationId: allocation.id,
        teamId: assignment.teamId,
        clubId: assignment.clubId,
        manuallyChanged: assignment.manuallyChanged ?? false,
      })),
    )

    return allocation.id
  })
}
