import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/src/db'
import { clubs } from '@/src/db/schema'

export async function GET() {
  const available = await db.query.clubs.findMany({
    where: eq(clubs.available, true),
    columns: { slug: true, name: true, description: true },
  })

  return NextResponse.json({
    ok: true,
    clubs: available.map((club) => ({ id: club.slug, name: club.name, description: club.description })),
  })
}
