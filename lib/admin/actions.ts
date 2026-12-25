'use server'

import { refresh, updateTag } from 'next/cache'
import { z } from 'zod'
import { refuse, type Result } from '@/lib/result'
import { SCHOOLS_TAG } from '@/lib/schools'
import { currentAdmin, type CurrentUser } from '@/lib/session'
import { SETTINGS_TAG } from '@/lib/settings'
import { deleteTeam, updateTeamAsAdmin } from '@/lib/teams/service'
import { userRoleEnum } from '@/src/db/schema'
import { deleteSchool, saveSchool } from './schools'
import { saveSettings } from './settings'
import { setUserBlocked, setUserRole, verifyUserByHand } from './users'

/** Every admin action goes through here: it checks the role again on the server. */
async function asAdmin(work: (admin: CurrentUser) => Promise<Result>, tag?: string): Promise<Result> {
  try {
    const admin = await currentAdmin()
    if (!admin) return refuse('not_allowed')
    const result = await work(admin)
    if (result.ok) {
      if (tag) updateTag(tag)
      refresh()
    }
    return result
  } catch (error) {
    if (error instanceof z.ZodError) return refuse('not_found')
    console.error('Admin action failed', error)
    return refuse('failed')
  }
}

const id = z.uuid()
const reasonText = z.string().trim().max(500).catch('')

export async function updateTeamAction(teamId: string, data: unknown, reason: string): Promise<Result> {
  return asAdmin((admin) => updateTeamAsAdmin(admin, id.parse(teamId), data, reasonText.parse(reason)))
}

export async function deleteTeamAction(teamId: string, confirmName: string, reason: string): Promise<Result> {
  return asAdmin((admin) =>
    deleteTeam(admin, id.parse(teamId), z.string().max(100).parse(confirmName), reasonText.parse(reason)),
  )
}

export async function setRoleAction(userId: string, role: string): Promise<Result> {
  return asAdmin((admin) => setUserRole(admin, id.parse(userId), z.enum(userRoleEnum.enumValues).parse(role)))
}

export async function setBlockedAction(userId: string, blocked: boolean): Promise<Result> {
  return asAdmin((admin) => setUserBlocked(admin, id.parse(userId), z.boolean().parse(blocked)))
}

export async function verifyUserAction(userId: string): Promise<Result> {
  return asAdmin((admin) => verifyUserByHand(admin, id.parse(userId)))
}

export async function saveSchoolAction(schoolId: string | null, data: unknown): Promise<Result> {
  return asAdmin((admin) => saveSchool(admin, id.nullable().parse(schoolId), data), SCHOOLS_TAG)
}

export async function deleteSchoolAction(schoolId: string): Promise<Result> {
  return asAdmin((admin) => deleteSchool(admin, id.parse(schoolId)), SCHOOLS_TAG)
}

export async function saveSettingsAction(data: unknown): Promise<Result> {
  return asAdmin((admin) => saveSettings(admin, data), SETTINGS_TAG)
}
