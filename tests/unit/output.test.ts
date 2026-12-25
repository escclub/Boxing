import { describe, expect, it } from 'vitest'
import { buildEmailList, buildRegistrationsSheet } from '@/lib/admin/export'
import { renderEmail } from '@/lib/email/templates'
import { unzip } from '../unzip'

const row = (over: object) => ({
  teamId: 't1',
  team: '=HYPERLINK("http://evil","x")',
  status: 'submitted' as const,
  school: 'ENSIA',
  leaderPhone: '+213550123456',
  submittedAt: new Date('2026-12-10T23:30:00Z'),
  fullName: 'محمد É',
  email: 'a@ensia.edu.dz',
  studentId: '000123',
  isLeader: true,
  ranking: ['Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham Hotspur'],
  ...over,
})

describe('exports', () => {
  const rows = [row({}), row({ fullName: 'Second', email: 'b@ensia.edu.dz', studentId: '000124', isLeader: false })]

  it('stores every value as text, so nothing runs as a formula and zeros survive', async () => {
    const files = unzip(await buildRegistrationsSheet(rows))
    const sheets = Object.keys(files).filter((name) => /worksheets\/sheet\d/.test(name))
    expect(sheets).toHaveLength(2)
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
