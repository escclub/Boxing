import { buildCsv, buildEmailList, buildExcelFile } from '@/lib/admin/export'
import { filterSchema, listPlayersForExport } from '@/lib/admin/registrations'
import { recordAudit } from '@/lib/audit'
import { currentAdmin } from '@/lib/session'
import { db } from '@/src/db'

const FILES = {
  csv: { name: 'registrations', type: 'text/csv; charset=utf-8', build: buildCsv, action: 'export.teams' },
  xlsx: {
    name: 'registrations',
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    build: buildExcelFile,
    action: 'export.teams',
  },
  txt: { name: 'emails', type: 'text/plain; charset=utf-8', build: buildEmailList, action: 'export.emails' },
} as const

const isKind = (kind: string): kind is keyof typeof FILES => Object.hasOwn(FILES, kind)

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const admin = await currentAdmin()
  const { kind } = await params
  // The same answer for "not an admin" and "does not exist".
  if (!admin || !isKind(kind)) return new Response('Not found', { status: 404 })

  const file = FILES[kind]
  const filters = filterSchema.parse(Object.fromEntries(new URL(request.url).searchParams))
  const rows = await listPlayersForExport(filters)
  const content = await file.build(rows)
  await recordAudit(db, admin, {
    action: file.action,
    entityType: 'export',
    after: { file: kind, players: rows.length, ...filters },
  })

  const day = new Date().toISOString().slice(0, 10)
  return new Response(typeof content === 'string' ? content : new Uint8Array(content), {
    headers: {
      'Content-Type': file.type,
      'Content-Disposition': `attachment; filename="${file.name}-${day}.${kind}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
