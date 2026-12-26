import { describe, expect, it } from 'vitest'
import { emailSchema, issuesToErrors, signUpSchema } from '@/lib/account-schema'
import { changedFields } from '@/lib/audit'
import { registrationState } from '@/lib/registration-window'
import { clubIds } from '@/lib/site-config'
import { checkTeam, type TeamDraft, type TeamRules } from '@/lib/teams/schema'
import { algiersInputToIso, formatDateTime, isoToAlgiersInput } from '@/lib/time'

const schools = [
  { id: 'one', name: 'One', domains: ['ensia.edu.dz'] },
  { id: 'two', name: 'Two', domains: ['other.dz', 'mail.other.dz'] },
]

const valid = (size = 6): TeamDraft => ({
  name: 'Falcons',
  schoolId: 'one',
  leaderPhone: '+213 550 12 34 56',
  players: Array.from({ length: size }, (_, index) => ({
    fullName: `Player ${index}`,
    email: `p${index}@ensia.edu.dz`,
    studentId: `2024-${100 + index}`,
  })),
  ranking: [...clubIds],
  declaration: true,
  achievements: '',
})

function errorsOf(change: (team: TeamDraft) => void, size?: number, rules?: Partial<TeamRules>) {
  const team = valid(size)
  change(team)
  const result = checkTeam(team, { schools, mixedSchools: true, ...rules })
  return result.success ? {} : issuesToErrors(result.error.issues)
}

describe('team rules', () => {
  it('accepts 6 to 10 players and nothing else', () => {
    for (const size of [6, 10]) expect(errorsOf(() => {}, size)).toEqual({})
    for (const size of [5, 11]) expect(errorsOf(() => {}, size)).toEqual({ players: 'squadSize' })
  })

  it('points at the exact field that is wrong', () => {
    expect(errorsOf((team) => (team.name = ' '))).toEqual({ name: 'teamName' })
    expect(errorsOf((team) => (team.name = 'x'.repeat(41)))).toEqual({ name: 'teamNameLong' })
    expect(errorsOf((team) => (team.schoolId = 'unknown'))).toEqual({ schoolId: 'school' })
    expect(errorsOf((team) => (team.leaderPhone = '12'))).toEqual({ leaderPhone: 'phone' })
    expect(errorsOf((team) => (team.players[3].fullName = ''))).toEqual({ 'players.3.fullName': 'fullName' })
    expect(errorsOf((team) => (team.players[2].email = 'nope'))).toEqual({ 'players.2.email': 'email' })
    expect(errorsOf((team) => (team.players[5].studentId = 'a b c'))).toEqual({
      'players.5.studentId': 'studentIdFormat',
    })
    expect(errorsOf((team) => (team.declaration = false))).toEqual({ declaration: 'declaration' })
  })

  it('only accepts school emails, from any listed school', () => {
    expect(errorsOf((team) => (team.players[1].email = 'someone@mail.other.dz'))).toEqual({})
    for (const email of ['a@gmail.com', 'a@ensia.edu.dz.evil.com', 'a@evil-ensia.edu.dz']) {
      expect(errorsOf((team) => (team.players[1].email = email))).toEqual({ 'players.1.email': 'emailDomain' })
    }
  })

  it('keeps a team to its own school when mixing is off', () => {
    const oneSchool = { mixedSchools: false }
    const mixed = (team: TeamDraft) => (team.players[1].email = 'someone@other.dz')
    expect(errorsOf(() => {}, 6, oneSchool)).toEqual({})
    expect(errorsOf(mixed, 6, oneSchool)).toEqual({ 'players.1.email': 'emailOtherSchool' })
    // A school's second domain still counts as the same school.
    const second = (team: TeamDraft) => {
      team.schoolId = 'two'
      team.players.forEach((player, index) => (player.email = `p${index}@${index % 2 ? 'other.dz' : 'mail.other.dz'}`))
    }
    expect(errorsOf(second, 6, oneSchool)).toEqual({})
    // Mistakes elsewhere are still reported at the same time.
    const several = (team: TeamDraft) => {
      mixed(team)
      team.players[2].email = 'x@gmail.com'
      team.players[4].studentId = team.players[3].studentId
    }
    expect(errorsOf(several, 6, oneSchool)).toEqual({
      'players.1.email': 'emailOtherSchool',
      'players.2.email': 'emailDomain',
      'players.4.studentId': 'studentIdTwice',
    })
    expect(errorsOf((team) => (team.schoolId = ''), 6, oneSchool)).toEqual({ schoolId: 'school' })
  })

  it('lets a saved team keep players from other schools, but not add more or change school', () => {
    const saved = valid()
    saved.players[1].email = 'kept@other.dz'
    const rules = { mixedSchools: false, saved }
    const keep = (team: TeamDraft) => (team.players[1].email = 'KEPT@other.dz')
    expect(errorsOf(keep, 6, rules)).toEqual({})
    const addOne = (team: TeamDraft) => {
      keep(team)
      team.players[2].email = 'new@other.dz'
    }
    expect(errorsOf(addOne, 6, rules)).toEqual({ 'players.2.email': 'emailOtherSchool' })
    const changeSchool = (team: TeamDraft) => {
      keep(team)
      team.schoolId = 'two'
    }
    // Only the player who really is from the new school is accepted.
    expect(Object.keys(errorsOf(changeSchool, 6, rules))).toEqual(
      [0, 2, 3, 4, 5].map((index) => `players.${index}.email`),
    )
  })

  it('sees through case and Arabic digits when a player is listed twice', () => {
    expect(errorsOf((team) => (team.players[1].email = 'P0@ENSIA.edu.dz'))).toEqual({
      'players.1.email': 'emailTwice',
    })
    expect(errorsOf((team) => (team.players[1].studentId = '٢٠٢٤-١٠٠'))).toEqual({
      'players.1.studentId': 'studentIdTwice',
    })
  })

  it('reports a repeated player together with mistakes elsewhere', () => {
    const errors = errorsOf((team) => {
      team.players[1].studentId = team.players[0].studentId
      team.ranking = []
      team.declaration = false
    })
    expect(errors).toEqual({ 'players.1.studentId': 'studentIdTwice', ranking: 'ranking', declaration: 'declaration' })
  })

  it('needs all six clubs, each once', () => {
    expect(errorsOf((team) => (team.ranking = []))).toEqual({ ranking: 'ranking' })
    expect(errorsOf((team) => (team.ranking = team.ranking.slice(1)))).toEqual({ ranking: 'ranking' })
    expect(errorsOf((team) => (team.ranking[1] = team.ranking[0]))).toEqual({ ranking: 'ranking' })
  })
})

describe('accounts', () => {
  it('tidies names and emails', () => {
    const account = { name: '  Amina   B  ', displayName: ' ami ', email: ' A@Ensia.EDU.dz ', password: '12345678' }
    expect(signUpSchema.parse({ ...account, locale: 'xx' })).toMatchObject({
      name: 'Amina B',
      displayName: 'ami',
      email: 'a@ensia.edu.dz',
      locale: 'en',
    })
    expect(signUpSchema.safeParse({ ...account, password: '1234567' }).success).toBe(false)
    expect(emailSchema.safeParse('a@b@c.dz').success).toBe(false)
  })
})

describe('registration window', () => {
  const opens = '2026-12-01T08:00:00.000Z'
  const closes = '2026-12-20T22:59:00.000Z'
  const at = (now: string, window = { registrationOpensAt: opens as string | null, registrationClosesAt: closes as string | null }) =>
    registrationState(window, new Date(now))

  it('opens and closes at the exact moment', () => {
    expect(at('2026-12-01T07:59:59.999Z')).toBe('upcoming')
    expect(at(opens)).toBe('open')
    expect(at('2026-12-20T22:58:59.999Z')).toBe('open')
    expect(at(closes)).toBe('closed')
  })

  it('stays closed until an opening date is set', () => {
    expect(at(opens, { registrationOpensAt: null, registrationClosesAt: null })).toBe('unannounced')
    expect(at('2027-06-01T00:00:00Z', { registrationOpensAt: opens, registrationClosesAt: null })).toBe('open')
  })
})

describe('dates', () => {
  it('reads and shows Algiers time', () => {
    expect(algiersInputToIso('2027-01-02T18:00')).toBe('2027-01-02T17:00:00.000Z')
    expect(isoToAlgiersInput('2027-01-02T23:30:00.000Z')).toBe('2027-01-03T00:30')
    expect(algiersInputToIso('')).toBeNull()
    for (const locale of ['en', 'fr', 'ar']) {
      expect(formatDateTime('2027-01-02T17:00:00Z', locale)).toMatch(/2027/)
      expect(formatDateTime('2027-01-02T17:00:00Z', locale)).not.toMatch(/[\u0660-\u0669]/)
    }
  })
})

describe('audit', () => {
  it('keeps only what changed', () => {
    expect(changedFields({ a: 1, b: [1, 2] }, { a: 2, b: [1, 2] })).toEqual({ before: { a: 1 }, after: { a: 2 } })
    expect(changedFields({ a: [1] }, { a: [1] })).toBeNull()
  })
})
