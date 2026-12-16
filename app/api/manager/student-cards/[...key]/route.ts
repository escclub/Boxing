import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/src/db'
import { players } from '@/src/db/schema'
import { getPrivateFile } from '@/lib/private-file-storage'

export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  const authorization = request.headers.get('authorization')
  if (
    !process.env.MANAGER_API_KEY ||
    authorization !== `Bearer ${process.env.MANAGER_API_KEY}`
  ) {
    return NextResponse.json({ ok: false, code: 'unauthorized', message: 'Unauthorized.' }, { status: 401 })
  }

  const { key } = await context.params
  const storageKey = key.join('/')
  const player = await db.query.players.findFirst({
    where: eq(players.studentCardKey, storageKey),
  })
  if (!player) {
    return NextResponse.json({ ok: false, code: 'document_not_found', message: 'Document not found.' }, { status: 404 })
  }

  try {
    const file = await getPrivateFile(storageKey)
    if (file.kind === 'redirect') {
      return NextResponse.redirect(file.url)
    }
    return new NextResponse(file.bytes, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ ok: false, code: 'document_unavailable', message: 'Document unavailable.' }, { status: 404 })
  }
}
