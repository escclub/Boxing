export interface AllocationTeamInput {
  teamId: string
  rankedClubIds: Array<{
    clubId: string
    rank: number
  }>
}

export interface TimefoldAllocationInput {
  objective: 'minimize_total_preference_rank'
  teams: AllocationTeamInput[]
}

export interface TimefoldAssignmentOutput {
  teamId: string
  clubId: string
  assignedPreferenceRank: number
}

export interface TimefoldAllocationOutput {
  objectiveValue: number
  assignments: TimefoldAssignmentOutput[]
}
