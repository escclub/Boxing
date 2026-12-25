import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveSchool } from '@/lib/admin/schools'
import {
  deleteTeam,
  readDraft,
  readTeam,
  saveDraft,
  submitTeam,
  updateOwnTeam,
  updateTeamAsAdmin,
} from '@/lib/teams/service'
import { db } from '@/src/db'
import { auditLog, players, teams, users } from '@/src/db/schema'
import { addUser, DAY, reset, setWindow, team } from './helpers'

let school: { id: string }
let admin: Awaited<ReturnType<typeof addUser>>

beforeEach(async () => {
  ;({ school, admin } = await reset())
  await setWindow(admin, -DAY, DAY)
})

async function submitted(tag: string) {
  const leader = await addUser()
  const result = await submitTeam(leader, team(tag, school.id))
  if (!result.ok) throw new Error(JSON.stringify(result))
  return { leader, id: result.teamId }
}

describe('submitting', () => {
  it('saves the squad with the account as leader, whatever was sent', async () => {
    const { leader, id } = await submitted('A')
    const saved = (await readTeam({ id }))!
    expect(saved).toMatchObject({ name: 'Team A', status: 'submitted', ownerUserId: leader.id })
    expect(saved.players[0]).toMatchObject({ fullName: leader.name, email: leader.email, isLeader: true })
    expect(saved.players.filter((player) => player.isLeader)).toHaveLength(1)
    expect(saved.players).toHaveLength(6)
    expect(saved.ranking).toHaveLength(6)
    const [entry] = await db.select().from(auditLog).where(eq(auditLog.action, 'team.submit'))
    expect(entry).toMatchObject({ actorUserId: leader.id, entityId: id })
  })

  it('names the players, IDs and team names that are already taken', async () => {
    await submitted('A')
    const leader = await addUser()
    const clash = team('B', school.id)
    clash.name = 'TEAM a'
    clash.players[2].studentId = 'a-003'
    clash.players[4].email = 'A.4@ensia.edu.dz'
    expect(await submitTeam(leader, clash)).toEqual({
      ok: false,
      code: 'already_registered',
      errors: { name: 'teamNameTaken', 'players.2.studentId': 'studentIdTaken', 'players.4.email': 'emailTaken' },
    })
    expect(await db.$count(teams)).toBe(1)
  })

  it('treats accents and Arabic names correctly', async () => {
    const first = await addUser()
    await submitTeam(first, { ...team('A', school.id), name: 'Équipe الصقور' })
    const second = await addUser()
    expect(await submitTeam(second, { ...team('B', school.id), name: 'éQUIPE الصقور' })).toMatchObject({
      errors: { name: 'teamNameTaken' },
    })
  })

  it('lets only one team win when two share a player at the same moment', async () => {
    const leaders = await Promise.all(Array.from({ length: 6 }, () => addUser()))
    const results = await Promise.all(
      leaders.map((leader, index) => {
        const data = team(`R${index}`, school.id)
        data.players[3].studentId = 'SHARED-1'
        return submitTeam(leader, data)
      }),
    )
    expect(results.filter((result) => result.ok)).toHaveLength(1)
    for (const result of results.filter((entry) => !entry.ok)) {
      expect(result).toMatchObject({ code: 'already_registered', errors: { 'players.3.studentId': 'studentIdTaken' } })
    }
    expect(await db.$count(teams)).toBe(1)
    expect(await db.$count(players)).toBe(6)
  })

  it('gives one leader one team, even on a double click', async () => {
    const leader = await addUser()
    const results = await Promise.all([
      submitTeam(leader, team('A', school.id)),
      submitTeam(leader, team('B', school.id)),
    ])
    expect(results.filter((result) => result.ok)).toHaveLength(1)
    expect(results.find((result) => !result.ok)).toMatchObject({ code: 'already_has_team' })
  })

  it('refuses junk without crashing', async () => {
    const leader = await addUser()
    for (const junk of [null, 'x', 7, [], {}, { players: 'x' }, { players: [null, 1] }]) {
      expect(await submitTeam(leader, junk)).toMatchObject({ ok: false, code: 'check_fields' })
    }
  })
})

describe('deadline', () => {
  it('is enforced on the server for drafts, submissions and edits', async () => {
    const { leader } = await submitted('A')
    const other = await addUser()
    for (const [opens, closes] of [
      [-2 * DAY, -DAY],
      [DAY, 2 * DAY],
      [null, null],
    ] as const) {
      await setWindow(admin, opens, closes)
      const refused = { ok: false, code: 'registration_closed' }
      expect(await submitTeam(other, team('B', school.id))).toMatchObject(refused)
      expect(await saveDraft(other, team('B', school.id))).toMatchObject(refused)
      expect(await updateOwnTeam(leader, team('A', school.id))).toMatchObject(refused)
    }
  })

  it('does not stop an admin', async () => {
    const { id } = await submitted('A')
    await setWindow(admin, -2 * DAY, -DAY)
    expect(await updateTeamAsAdmin(admin, id, { ...team('A', school.id), name: 'Renamed' }, 'typo')).toEqual({ ok: true })
    expect((await readTeam({ id }))!.name).toBe('Renamed')
  })
})

describe('drafts', () => {
  it('can be incomplete, reserve nothing, and disappear on submission', async () => {
    const leader = await addUser()
    const draft = { ...team('A', school.id), name: '', ranking: [], declaration: false }
    expect(await saveDraft(leader, draft)).toEqual({ ok: true })
    expect(await saveDraft(leader, { ...draft, name: 'Second try' })).toEqual({ ok: true })
    expect(await readDraft(leader.id)).toMatchObject({ name: 'Second try', ranking: [] })

    await submitted('A')
    expect(await submitTeam(leader, team('Z', school.id))).toMatchObject({ ok: true })
    expect(await readDraft(leader.id)).toBeNull()
    expect(await saveDraft(leader, draft)).toMatchObject({ code: 'already_has_team' })
  })
})

describe('editing', () => {
  it('replaces the squad and logs only what changed', async () => {
    const { leader, id } = await submitted('A')
    const next = team('A', school.id, 7)
    next.players[1].fullName = 'New Name'
    expect(await updateOwnTeam(leader, next)).toEqual({ ok: true })
    const saved = (await readTeam({ id }))!
    expect(saved.players).toHaveLength(7)
    expect(saved.players[1].fullName).toBe('New Name')
    const [entry] = await db.select().from(auditLog).where(eq(auditLog.action, 'team.update'))
    expect(Object.keys(entry.after as object)).toEqual(['players'])
  })

  it('lets players swap places without clashing with themselves', async () => {
    const { leader, id } = await submitted('A')
    const next = team('A', school.id)
    ;[next.players[1], next.players[2]] = [next.players[2], next.players[1]]
    expect(await updateOwnTeam(leader, next)).toEqual({ ok: true })
    expect((await readTeam({ id }))!.players[1].studentId).toBe('A-002')
  })

  it('refuses a player from another team', async () => {
    await submitted('A')
    const { leader } = await submitted('B')
    const next = team('B', school.id)
    next.players[5].studentId = 'A-005'
    expect(await updateOwnTeam(leader, next)).toMatchObject({ errors: { 'players.5.studentId': 'studentIdTaken' } })
  })

  it('is closed for a rejected team', async () => {
    const { leader, id } = await submitted('A')
    await db.update(teams).set({ status: 'rejected' }).where(eq(teams.id, id))
    expect(await updateOwnTeam(leader, team('A', school.id))).toMatchObject({ code: 'team_locked' })
  })

  it('gives a leader no way to reach another team', async () => {
    const { id } = await submitted('A')
    const stranger = await addUser()
    expect(await updateOwnTeam(stranger, { ...team('A', school.id), id })).toMatchObject({ code: 'not_found' })
  })
})

describe('players from different schools', () => {
  const mixed = (tag: string) => {
    const data = team(tag, school.id)
    data.players[1].email = `${tag}@esi.dz`.toLowerCase()
    return data
  }

  beforeEach(async () => {
    const esi = { name: 'ESI', domains: 'esi.dz', teamSlots: '1', active: true }
    expect(await saveSchool(admin, null, esi)).toEqual({ ok: true })
  })

  it('are allowed or refused by the switch in the settings', async () => {
    expect(await submitTeam(await addUser(), mixed('A'))).toMatchObject({ ok: true })
    await setWindow(admin, -DAY, DAY, false)
    expect(await submitTeam(await addUser(), mixed('B'))).toEqual({
      ok: false,
      code: 'check_fields',
      errors: { 'players.1.email': 'emailOtherSchool' },
    })
    expect(await submitTeam(await addUser(), team('B', school.id))).toMatchObject({ ok: true })
  })

  it('stay on a registered team after the switch is turned off, and an admin may still add one', async () => {
    const leader = await addUser()
    const result = await submitTeam(leader, mixed('A'))
    if (!result.ok) throw new Error(result.code)
    await setWindow(admin, -DAY, DAY, false)
    const next = mixed('A')
    next.players[1].fullName = 'New Spelling'
    expect(await updateOwnTeam(leader, next)).toEqual({ ok: true })
    next.players[2].email = 'another@esi.dz'
    expect(await updateOwnTeam(leader, next)).toMatchObject({ errors: { 'players.2.email': 'emailOtherSchool' } })
    expect(await updateTeamAsAdmin(admin, result.teamId, next)).toEqual({ ok: true })
  })
})

describe('deleting', () => {
  it('needs the exact name, frees the players and keeps a record', async () => {
    const { leader, id } = await submitted('A')
    expect(await deleteTeam(admin, id, 'Team B')).toMatchObject({ code: 'confirm_name' })
    expect(await deleteTeam(admin, id, 'Team A', 'duplicate')).toEqual({ ok: true })
    expect(await deleteTeam(admin, id, 'Team A')).toMatchObject({ code: 'not_found' })
    expect(await db.$count(players)).toBe(0)
    expect(await db.$count(users, eq(users.id, leader.id))).toBe(1)
    const [entry] = await db.select().from(auditLog).where(eq(auditLog.action, 'team.delete'))
    expect(entry).toMatchObject({ reason: 'duplicate', entityLabel: 'Team A' })
    expect((entry.before as { players: string[] }).players).toHaveLength(6)
    expect(await submitTeam(leader, team('A', school.id))).toMatchObject({ ok: true })
  })
})
