import { describe, expect, it } from 'vitest'
import { buildCsv, buildEmailList, buildExcelFile } from '@/lib/admin/export'
import { renderEmail } from '@/lib/email/templates'
import { unzip } from '../unzip'

const row = (over: object) => ({
  teamId: 't1',
  team: '=HYPERLINK("http://evil","x")',
  status: 'submitted' as const,
  school: 'ENSIA',
  leaderPhone: '+213550123456',
  declarationAccepted: true,
  submittedAt: new Date('2026-12-10T23:30:00Z'),
  updatedAt: new Date('2026-12-11T08:05:00Z'),
  playerCount: 2,
  position: 0,
  fullName: 'محمد É',
  email: 'a@ensia.edu.dz',
  studentId: '000123',
  isLeader: true,
  playerSchool: 'ENSIA',
  ranking: ['Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham Hotspur'],
  ...over,
})

describe('exports', () => {
  const rows = [row({}), row({ fullName: 'Second', email: 'b@ensia.edu.dz', studentId: '000124', isLeader: false, position: 1 })]

  it('puts every detail of every player in the CSV, not only of the leader', () => {
    const team = 'Falcons, "A"'
    const second = { fullName: 'Second', email: 'b@esi.dz', studentId: '000124', isLeader: false, position: 1 }
    const lines = buildCsv([row({ team }), row({ team, ...second, playerSchool: 'ESI' })]).split('\r\n')
    const clubs = 'Arsenal,Chelsea,Liverpool,Manchester City,Manchester United,Tottenham Hotspur'
    const end = `+213550123456,${clubs},Yes,2026-12-11 00:30,2026-12-11 09:05`
    expect(lines).toEqual([
      '\uFEFFTeam,Status,Team school,Players in team,Player number,Role,Full name,School email,Student ID,Player school,' +
        'Leader phone,Club choice 1,Club choice 2,Club choice 3,Club choice 4,Club choice 5,Club choice 6,' +
        'Declaration accepted,Submitted (Algiers),Last changed (Algiers)',
      `"Falcons, ""A""",submitted,ENSIA,2,1,Leader,محمد É,a@ensia.edu.dz,000123,ENSIA,${end}`,
      `"Falcons, ""A""",submitted,ENSIA,2,2,Player,Second,b@esi.dz,000124,ESI,${end}`,
      '',
    ])
  })

  it('never lets a CSV value run as a formula', () => {
    for (const team of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1']) {
      expect(buildCsv([row({ team })]).split('\r\n')[1]).toMatch(/^"?'/)
    }
  })

  it('stores every value as text in the Excel file, so nothing runs as a formula and zeros survive', async () => {
    const files = unzip(await buildExcelFile(rows))
    const everything = Object.values(files).join('\n')
    expect(everything).not.toMatch(/<f[ >]/)
    for (const text of ['=HYPERLINK(', '000123', '+213550123456', 'محمد É', 'Tottenham Hotspur']) {
      expect(everything).toContain(text)
    }
    // 23:30 UTC is already the next day in Algiers.
    expect(everything).toMatch(/2026-12-11/)
  })

  it('lists each email once', () => {
    expect(buildEmailList([...rows, rows[0]])).toBe('a@ensia.edu.dz\r\nb@ensia.edu.dz\r\n')
  })
})

describe('emails', () => {
  it('shows names as text, never as HTML', () => {
    const { html, text } = renderEmail('ar', {
      subject: 'Subject',
      greeting: 'Hi <img src=x onerror=alert(1)>',
      paragraphs: ['Body'],
      button: { label: 'Open', url: 'https://example.test/?a=1&b="2"' },
      footer: 'Footer',
    })
    expect(html).toContain('dir="rtl"')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('b="2"')
    expect(text).toContain('Open: https://example.test/?a=1&b="2"')
  })
})
