import 'server-only'
import writeExcelFile from 'write-excel-file/node'
import { TIME_ZONE } from '@/lib/time'
import type { listPlayersForExport } from './registrations'

type Rows = Awaited<ReturnType<typeof listPlayersForExport>>

const submittedAt = new Intl.DateTimeFormat('en-CA', {
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
})

/**
 * Two sheets: one row per team, one row per player. Every cell is written as
 * text, so a name such as "=1+1" is shown and never run as a formula.
 */
export async function buildRegistrationsSheet(rows: Rows): Promise<Buffer> {
  const text = (value: string | null) => ({ value: value ?? '', type: String })
  const header = (titles: string[]) => titles.map((value) => ({ value, type: String, fontWeight: 'bold' as const }))
  const ranks = [1, 2, 3, 4, 5, 6]

  const teams = [...new Map(rows.map((row) => [row.teamId, row])).values()].map((team) => {
    const squad = rows.filter((row) => row.teamId === team.teamId)
    const leader = squad.find((player) => player.isLeader)
    return [
      text(team.team),
      text(team.status),
      text(team.school),
      text(leader?.fullName ?? ''),
      text(leader?.email ?? ''),
      text(team.leaderPhone),
      { value: squad.length, type: Number },
      text(team.submittedAt ? submittedAt.format(team.submittedAt) : ''),
      ...ranks.map((rank) => text(team.ranking?.[rank - 1] ?? '')),
    ]
  })
  const people = rows.map((row) => [
    text(row.team),
    text(row.status),
    text(row.school),
    text(row.fullName),
    text(row.isLeader ? 'Leader' : 'Player'),
    text(row.email),
    text(row.studentId),
  ])

  const widths = (sizes: number[]) => sizes.map((width) => ({ width }))
  return writeExcelFile([
    {
      sheet: 'Teams',
      data: [
        header([
          'Team', 'Status', 'School', 'Leader', 'Leader email', 'Leader phone', 'Players', 'Submitted (Algiers)',
          ...ranks.map((rank) => `Club choice ${rank}`),
        ]),
        ...teams,
      ],
      columns: widths([24, 12, 24, 26, 32, 18, 9, 20, 20, 20, 20, 20, 20, 20]),
      stickyRowsCount: 1,
    },
    {
      sheet: 'Players',
      data: [header(['Team', 'Status', 'School', 'Full name', 'Role', 'School email', 'Student ID']), ...people],
      columns: widths([24, 12, 24, 28, 10, 34, 18]),
      stickyRowsCount: 1,
    },
  ]).toBuffer()
}

/** One address per line, each only once. */
export const buildEmailList = (rows: Rows) => `${[...new Set(rows.map((row) => row.email))].join('\r\n')}\r\n`
