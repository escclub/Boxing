import { buildEmailList, buildRegistrationsSheet } from '@/lib/admin/export'
import { filterSchema, listPlayersForExport } from '@/lib/admin/registrations'
import { recordAudit } from '@/lib/audit'
import { currentAdmin } from '@/lib/session'
import { db } from '@/src/db'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const admin = await currentAdmin()
  const { kind } = await params
  // The same answer for "not an admin" and "does not exist".
  if (!admin || (kind !== 'teams' && kind !== 'emails')) return new Response('Not found', { status: 404 })

  const filters = filterSchema.parse(Object.fromEntries(new URL(request.url).searchParams))
  const rows = await listPlayersForExport(filters)
  const file = kind === 'teams' ? await buildRegistrationsSheet(rows) : buildEmailList(rows)
  await recordAudit(db, admin, {
    action: `export.${kind}`,
    entityType: 'export',
    after: { players: rows.length, ...filters },
  })

  const day = new Date().toISOString().slice(0, 10)
  const name = kind === 'teams' ? `registrations-${day}.xlsx` : `emails-${day}.txt`
  return new Response(typeof file === 'string' ? file : new Uint8Array(file), {
    headers: {
      'Content-Type': kind === 'teams' ? XLSX : 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
