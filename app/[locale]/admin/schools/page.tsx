import { GraduationCap } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SchoolEditor } from '@/components/admin/school-editor'
import { Disclosure, PageHeader, Panel, Tag } from '@/components/admin/ui'
import { readSchools } from '@/lib/schools'
import { requireAdmin } from '@/lib/session'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('schools') }
}

export default async function SchoolsPage() {
  await requireAdmin('/admin/schools')
  const [t, schools] = await Promise.all([getTranslations('admin'), readSchools()])
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('schools')} text={t('schoolsText')} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="flex flex-col gap-3">
          {schools.map((school) => (
            <li key={school.id}>
              <Disclosure
                icon={GraduationCap}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {school.name}
                    {!school.active && <Tag tone="warning">{t('inactive')}</Tag>}
                  </span>
                }
                text={
                  <span className="flex flex-wrap gap-x-4 gap-y-1">
                    <bdi dir="ltr" className="break-all">
                      {school.domains.map((domain) => `@${domain}`).join(', ')}
                    </bdi>
                    <span className="tabular-nums">
                      {t('labelled', { label: t('teamSlots'), value: school.teamSlots })}
                    </span>
                  </span>
                }
              >
                <SchoolEditor school={school} />
              </Disclosure>
            </li>
          ))}
        </ul>
        <Panel title={t('addSchool')} className="xl:sticky xl:top-10">
          <div className="p-5">
            <SchoolEditor school={null} />
          </div>
        </Panel>
      </div>
    </div>
  )
}
