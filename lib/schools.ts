import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { db, type Executor } from '@/src/db'
import { schoolDomains, schools } from '@/src/db/schema'

export interface School {
  id: string
  name: string
  teamSlots: number
  active: boolean
  domains: string[]
}

export const SCHOOLS_TAG = 'schools'

export async function readSchools(executor: Executor = db): Promise<School[]> {
  const rows = await executor
    .select({
      id: schools.id,
      name: schools.name,
      teamSlots: schools.teamSlots,
      active: schools.active,
      domain: schoolDomains.domain,
    })
    .from(schools)
    .leftJoin(schoolDomains, eq(schoolDomains.schoolId, schools.id))
    .orderBy(asc(schools.name), asc(schoolDomains.domain))

  const byId = new Map<string, School>()
  for (const { domain, ...row } of rows) {
    const school = byId.get(row.id) ?? { ...row, domains: [] }
    if (domain) school.domains.push(domain)
    byId.set(row.id, school)
  }
  return [...byId.values()]
}

/** For display. */
export const getSchools = cache(
  unstable_cache(() => readSchools(), ['schools'], { tags: [SCHOOLS_TAG], revalidate: 60 }),
)

export const activeSchools = (all: School[]) => all.filter((school) => school.active)
