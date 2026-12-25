import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { countByStatus, filterSchema, listPlayersForExport, listRegistrations } from '@/lib/admin/registrations'
import { deleteSchool, saveSchool } from '@/lib/admin/schools'
import { saveSettings } from '@/lib/admin/settings'
import { listUsers, setUserBlocked, setUserRole, verifyUserByHand } from '@/lib/admin/users'
import { secondsUntilAllowed } from '@/lib/rate-limit'
import { readSchools } from '@/lib/schools'
import { readSettings } from '@/lib/settings'
import { saveDraft, submitTeam, updateOwnTeam } from '@/lib/teams/service'
import { db } from '@/src/db'
import { auditLog, sessions, users } from '@/src/db/schema'
import { addUser, DAY, reset, setWindow, team } from './helpers'

vi.mock('@/lib/session', () => ({ currentAdmin: async () => null, getCurrentUser: async () => null }))

let school: { id: string }
let admin: Awaited<ReturnType<typeof addUser>>

beforeEach(async () => {
  ;({ school, admin } = await reset())
  await setWindow(admin, -DAY, DAY)
})

const lastEntry = async (action: string) =>
  (await db.select().from(auditLog).where(eq(auditLog.action, action))).at(-1)

describe('server actions', () => {
  it('all refuse someone who is not signed in as an admin', async () => {
    const actions = await import('@/lib/admin/actions')
    const id = crypto.randomUUID()
    const before = await db.$count(auditLog)
    for (const [name, action] of Object.entries(actions)) {
      const result = await (action as (...args: unknown[]) => Promise<unknown>)(id, 'admin', 'x')
      expect(result, name).toEqual({ ok: false, code: 'not_allowed' })
    }
    for (const [name, action] of Object.entries(await import('@/lib/teams/actions'))) {
      expect(await action({}), name).toEqual({ ok: false, code: 'signed_out' })
    }
    expect(await db.$count(auditLog)).toBe(before)
  })
})

describe('registrations list', () => {
  it('filters, searches and never exports drafts', async () => {
    const first = await addUser()
    const second = await addUser()
    const drafting = await addUser()
    await submitTeam(first, team('Alpha', school.id))
    await submitTeam(second, team('Beta', school.id, 8))
    await saveDraft(drafting, { ...team('Gamma', school.id), name: 'Gamma draft' })

    const list = async (query: object) => (await listRegistrations(filterSchema.parse(query))).map((row) => row.name)
    expect(await list({})).toEqual(['Team Beta', 'Team Alpha', 'Gamma draft'])
    expect(await list({ status: 'draft' })).toEqual(['Gamma draft'])
    expect(await list({ status: 'accepted' })).toEqual([])
    expect(await list({ q: 'beta-007' })).toEqual(['Team Beta'])
    expect(await list({ q: first.email.toUpperCase() })).toEqual(['Team Alpha'])
    expect(await list({ q: '%' })).toEqual([])
    expect(await list({ q: "' or 1=1 --" })).toEqual([])
    expect(await list({ school: crypto.randomUUID() })).toEqual([])
    expect(await list({ status: 'nonsense', school: 'nonsense' })).toHaveLength(3)
    expect(await countByStatus()).toEqual({ draft: 1, submitted: 2, accepted: 0, waitlisted: 0, rejected: 0 })

    const exported = await listPlayersForExport(filterSchema.parse({}))
    expect(exported).toHaveLength(14)
    expect(exported[0]).toMatchObject({ team: 'Team Alpha', isLeader: true, email: first.email })
    expect(exported[0]).toMatchObject({ playerCount: 6, position: 0, playerSchool: 'ENSIA', declarationAccepted: true })
    expect(exported.filter((row) => row.team === 'Team Beta').map((row) => row.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(exported.every((row) => row.ranking.length === 6)).toBe(true)
    expect(await listPlayersForExport(filterSchema.parse({ q: 'beta' }))).toHaveLength(8)
  })
})

describe('users', () => {
  it('changes roles and signs a blocked account out at once', async () => {
    const user = await addUser()
    await db.insert(sessions).values({ userId: user.id, token: 'token', expiresAt: new Date(Date.now() + DAY) })
    expect(await setUserRole(admin, user.id, 'annotator')).toEqual({ ok: true })
    expect(await setUserBlocked(admin, user.id, true)).toEqual({ ok: true })
    expect(await db.$count(sessions)).toBe(0)
    expect(await lastEntry('user.role')).toMatchObject({ before: { role: 'participant' }, after: { role: 'annotator' } })
    expect(await setUserBlocked(admin, user.id, false)).toEqual({ ok: true })
    const { rows, total } = await listUsers({ q: user.email, role: 'annotator', page: 1 })
    expect(total).toBe(1)
    expect(rows[0]).toMatchObject({ id: user.id, blockedAt: null })
  })

  it('cannot leave the league without an admin', async () => {
    expect(await setUserRole(admin, admin.id, 'participant')).toMatchObject({ code: 'own_account' })
    expect(await setUserBlocked(admin, admin.id, true)).toMatchObject({ code: 'own_account' })
    const other = await addUser('admin')
    // Two admins remove each other at the same moment: one must stay.
    await Promise.all([setUserRole(admin, other.id, 'participant'), setUserRole(other, admin.id, 'participant')])
    expect(await db.$count(users, eq(users.role, 'admin'))).toBe(1)
  })

  it('refuses an account that is no longer an admin', async () => {
    const former = await addUser()
    expect(await setUserRole(former, former.id, 'admin')).toMatchObject({ code: 'not_allowed' })
  })

  it('can verify an email by hand', async () => {
    const user = await addUser()
    await db.update(users).set({ emailVerified: false }).where(eq(users.id, user.id))
    expect(await verifyUserByHand(admin, user.id)).toEqual({ ok: true })
    expect((await db.query.users.findFirst({ where: eq(users.id, user.id) }))!.emailVerified).toBe(true)
  })
})

describe('schools', () => {
  const other = { name: 'Other school', domains: '@other.dz, mail.other.dz', teamSlots: '1', active: true }

  it('adds, changes and removes schools and their domains', async () => {
    expect(await saveSchool(admin, null, other)).toEqual({ ok: true })
    const added = (await readSchools()).find((row) => row.name === 'Other school')!
    expect(added.domains).toEqual(['mail.other.dz', 'other.dz'])
    expect(await saveSchool(admin, added.id, { ...other, domains: 'new.dz' })).toEqual({ ok: true })
    expect((await readSchools()).find((row) => row.id === added.id)!.domains).toEqual(['new.dz'])
    expect(await deleteSchool(admin, added.id)).toEqual({ ok: true })
    expect(await readSchools()).toHaveLength(1)
  })

  it('explains what is wrong', async () => {
    expect(await saveSchool(admin, null, { ...other, domains: 'not a domain' })).toMatchObject({
      errors: { domains: 'domain' },
    })
    expect(await saveSchool(admin, null, { ...other, domains: 'ensia.edu.dz' })).toMatchObject({ code: 'domain_taken' })
    expect(await saveSchool(admin, null, { ...other, name: 'ensia' })).toMatchObject({ code: 'name_taken' })
    expect(await saveSchool(admin, null, { ...other, teamSlots: '9' })).toMatchObject({ errors: { teamSlots: 'teamSlots' } })
  })

  it('keeps a school that has teams, and lets its team keep editing after it is switched off', async () => {
    const leader = await addUser()
    await submitTeam(leader, team('A', school.id))
    expect(await deleteSchool(admin, school.id)).toMatchObject({ code: 'school_in_use' })
    await saveSchool(admin, school.id, { name: 'ENSIA', domains: 'ensia.edu.dz', teamSlots: '2', active: false })
    expect(await updateOwnTeam(leader, { ...team('A', school.id), name: 'Still here' })).toEqual({ ok: true })
    expect(await submitTeam(await addUser(), team('B', school.id))).toMatchObject({ code: 'check_fields' })
  })
})

describe('settings', () => {
  it('stores Algiers time, allows empty dates and logs only changes', async () => {
    const form = {
      leagueName: 'My League',
      registrationOpensAt: '2026-12-01T09:00',
      registrationClosesAt: '',
      mixedSchools: false,
    }
    expect(await saveSettings(admin, form)).toEqual({ ok: true })
    expect(await readSettings()).toEqual({
      leagueName: 'My League',
      registrationOpensAt: '2026-12-01T08:00:00.000Z',
      registrationClosesAt: null,
      mixedSchools: false,
    })
    const entries = await db.$count(auditLog)
    expect(await saveSettings(admin, form)).toEqual({ ok: true })
    expect(await db.$count(auditLog)).toBe(entries)
  })

  it('refuses a window that ends before it starts', async () => {
    const mixedSchools = true
    for (const [registrationOpensAt, registrationClosesAt] of [
      ['2026-12-02T09:00', '2026-12-01T09:00'],
      ['', '2026-12-01T09:00'],
    ]) {
      const form = { leagueName: 'X League', registrationOpensAt, registrationClosesAt, mixedSchools }
      expect(await saveSettings(admin, form)).toMatchObject({ code: 'window_order' })
    }
    const wrong = { leagueName: 'X', registrationOpensAt: 'soon', registrationClosesAt: '', mixedSchools }
    expect(await saveSettings(admin, wrong)).toMatchObject({
      errors: { leagueName: 'leagueName', registrationOpensAt: 'date' },
    })
  })
})

describe('attempt limits', () => {
  it('counts per subject, also when attempts arrive together', async () => {
    const limit = { max: 5, windowSeconds: 60 }
    const waits = await Promise.all(Array.from({ length: 8 }, () => secondsUntilAllowed('test', 'someone', limit)))
    expect(waits.filter((wait) => wait === null)).toHaveLength(5)
    expect(await secondsUntilAllowed('test', 'someone else', limit)).toBeNull()
  })
})
