'use server'

import { refresh } from 'next/cache'
import { inBackground } from '@/lib/background'
import { sendTeamSubmitted } from '@/lib/email/templates'
import { secondsUntilAllowed } from '@/lib/rate-limit'
import { refuse, type Result } from '@/lib/result'
import { getCurrentUser, type CurrentUser } from '@/lib/session'
import { appUrl } from '@/lib/urls'
import { readTeam, saveDraft, submitTeam, updateOwnTeam } from './service'

const LIMIT = { max: 60, windowSeconds: 10 * 60 }

async function asLeader(work: (user: CurrentUser) => Promise<Result>): Promise<Result> {
  const user = await getCurrentUser()
  if (!user) return refuse('signed_out')
  try {
    if ((await secondsUntilAllowed('team', user.id, LIMIT)) !== null) return refuse('too_many_attempts')
    return await work(user)
  } catch (error) {
    console.error('Saving a team failed', error)
    return refuse('failed')
  }
}

export async function saveDraftAction(data: unknown): Promise<Result> {
  return asLeader((user) => saveDraft(user, data))
}

export async function submitTeamAction(data: unknown): Promise<Result> {
  return asLeader(async (user) => {
    const result = await submitTeam(user, data)
    if (!result.ok) return result
    inBackground(async () => {
      const team = await readTeam({ id: result.teamId })
      if (team) await sendTeamSubmitted(user, appUrl('/team', user), team.name, team.players.length)
    })
    return { ok: true }
  })
}

export async function updateOwnTeamAction(data: unknown): Promise<Result> {
  return asLeader(async (user) => {
    const result = await updateOwnTeam(user, data)
    if (result.ok) refresh()
    return result
  })
}
