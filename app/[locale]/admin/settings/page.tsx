import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SettingsForm } from '@/components/admin/settings-form'
import { PageHeader } from '@/components/admin/ui'
import { registrationState } from '@/lib/registration-window'
import { requireAdmin } from '@/lib/session'
import { readSettings } from '@/lib/settings'
import { isoToAlgiersInput } from '@/lib/time'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('settings') }
}

const stateText = {
  unannounced: 'stateUnannounced',
  upcoming: 'stateUpcoming',
  open: 'stateOpen',
  closed: 'stateClosed',
} as const

export default async function SettingsPage() {
  await requireAdmin('/admin/settings')
  const [t, settings] = await Promise.all([getTranslations('admin'), readSettings()])
  const state = registrationState(settings)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('settings')} text={t('stateNow', { state: t(stateText[state]) })} />
      <SettingsForm
        initial={{
          leagueName: settings.leagueName,
          registrationOpensAt: isoToAlgiersInput(settings.registrationOpensAt),
          registrationClosesAt: isoToAlgiersInput(settings.registrationClosesAt),
          mixedSchools: settings.mixedSchools,
        }}
      />
    </div>
  )
}
