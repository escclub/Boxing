import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SchoolEditor } from '@/components/admin/school-editor'
import { readSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('schools') }
}

export default async function SchoolsPage() {
  await requireAdmin('/admin/schools')
  const [t, schools] = await Promise.all([getTranslations('admin'), readSchools()])
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-4xl font-bold uppercase">{t('schools')}</h1>
        <p className="mt-2 text-muted-foreground">{t('schoolsText')}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {schools.map((school) => (
          <li key={school.id} className="rounded-2xl border border-border bg-card p-4">
            <details>
              <summary className="cursor-pointer">
                <span className="font-semibold">{school.name}</span>
                <span className="ms-3 text-sm text-muted-foreground">
                  <bdi dir="ltr">{school.domains.map((domain) => `@${domain}`).join(', ')}</bdi>
                </span>
                {!school.active && <span className="ms-3 text-sm text-amber-200">{t('inactive')}</span>}
              </summary>
              <div className="mt-4">
                <SchoolEditor school={school} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="mb-4 font-display text-2xl font-bold uppercase">{t('addSchool')}</h2>
        <SchoolEditor school={null} />
      </section>
    </div>
  )
}
