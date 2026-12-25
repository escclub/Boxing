import 'server-only'
import writeExcelFile from 'write-excel-file/node'
import { TIME_ZONE } from '@/lib/time'
import type { listPlayersForExport } from './registrations'

type Row = Awaited<ReturnType<typeof listPlayersForExport>>[number]

const algiers = new Intl.DateTimeFormat('en-CA', {
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
})
const time = (date: Date | null) => (date ? algiers.format(date).replace(',', '') : '')

/** Everything a team registered, one row per player. The team's own details repeat on each of its rows. */
const COLUMNS: { title: string; width: number; value: (row: Row) => string }[] = [
  { title: 'Team', width: 24, value: (row) => row.team },
  { title: 'Status', width: 12, value: (row) => row.status },
  { title: 'Team school', width: 24, value: (row) => row.school },
  { title: 'Players in team', width: 15, value: (row) => String(row.playerCount) },
  { title: 'Player number', width: 14, value: (row) => String(row.position + 1) },
  { title: 'Role', width: 10, value: (row) => (row.isLeader ? 'Leader' : 'Player') },
  { title: 'Full name', width: 28, value: (row) => row.fullName },
  { title: 'School email', width: 34, value: (row) => row.email },
  { title: 'Student ID', width: 18, value: (row) => row.studentId },
  { title: 'Player school', width: 24, value: (row) => row.playerSchool ?? '' },
  { title: 'Leader phone', width: 18, value: (row) => row.leaderPhone },
  ...[1, 2, 3, 4, 5, 6].map((rank) => ({
    title: `Club choice ${rank}`,
    width: 20,
    value: (row: Row) => row.ranking?.[rank - 1] ?? '',
  })),
  { title: 'Declaration accepted', width: 20, value: (row) => (row.declarationAccepted ? 'Yes' : 'No') },
  { title: 'Submitted (Algiers)', width: 20, value: (row) => time(row.submittedAt) },
  { title: 'Last changed (Algiers)', width: 22, value: (row) => time(row.updatedAt) },
]

/** Spreadsheets run text that starts like a formula. Phone numbers such as +213 may keep their plus. */
const looksLikeFormula = (text: string) => /^[=+\-@\t\r]/.test(text) && !/^\+[\d\s-]+$/.test(text)

function csvCell(text: string) {
  const safe = looksLikeFormula(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** Opens anywhere. The mark at the start tells Excel that the text is UTF-8, which Arabic names need. */
export function buildCsv(rows: Row[]): string {
  const lines = [COLUMNS.map((column) => column.title), ...rows.map((row) => COLUMNS.map((column) => column.value(row)))]
  return `\uFEFF${lines.map((cells) => cells.map(csvCell).join(',')).join('\r\n')}\r\n`
}

/** The same table for Excel. Every cell is stored as text, so zeros at the start stay and nothing runs. */
export async function buildExcelFile(rows: Row[]): Promise<Buffer> {
  return writeExcelFile([
    {
      sheet: 'Registrations',
      data: [
        COLUMNS.map(({ title }) => ({ value: title, type: String, fontWeight: 'bold' as const })),
        ...rows.map((row) => COLUMNS.map(({ value }) => ({ value: value(row), type: String }))),
      ],
      columns: COLUMNS.map(({ width }) => ({ width })),
      stickyRowsCount: 1,
    },
  ]).toBuffer()
}

/** One address per line, each only once. */
export const buildEmailList = (rows: Row[]) => `${[...new Set(rows.map((row) => row.email))].join('\r\n')}\r\n`
