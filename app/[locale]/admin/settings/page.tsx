import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SettingsForm } from '@/components/admin/settings-form'
import { Notice } from '@/components/ui/form'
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
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-4xl font-bold uppercase">{t('settings')}</h1>
      <Notice tone="info">{t('stateNow', { state: t(stateText[registrationState(settings)]) })}</Notice>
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
