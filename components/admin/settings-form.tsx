'use client'

import { useState } from 'react'
import { Switch } from '@/components/admin/switch'
import { adminButton, Outcome } from '@/components/admin/ui'
import { useAction } from '@/components/admin/use-action'
import { TextField } from '@/components/register/form-controls'
import { useFieldErrors } from '@/components/use-field-errors'
import { saveSettingsAction } from '@/lib/admin/actions'
import { cn } from '@/lib/utils'

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0 px-5 py-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 sm:px-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 lg:mb-0">
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
      {children}
    </fieldset>
  )
}

export function SettingsForm({
  initial,
}: {
  initial: { leagueName: string; registrationOpensAt: string; registrationClosesAt: string; mixedSchools: boolean }
}) {
  const { t, busy, errors, message, run } = useAction()
  const errorText = useFieldErrors(errors)
  const [values, setValues] = useState(initial)
  const set = (field: 'leagueName' | 'registrationOpensAt' | 'registrationClosesAt') =>
    (event: React.ChangeEvent<HTMLInputElement>) => setValues({ ...values, [field]: event.target.value })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    void run(() => saveSettingsAction(values))
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-4xl rounded-2xl border border-border bg-card">
      <div className="divide-y divide-border">
        <Section title={t('admin.leagueSection')} text={t('admin.leagueSectionText')}>
          <TextField
            label={t('admin.leagueName')}
            value={values.leagueName}
            onChange={set('leagueName')}
            error={errorText('leagueName')}
          />
        </Section>
        <Section title={t('admin.windowSection')} text={t('admin.windowSectionText')}>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label={t('admin.opensAt')}
              hint={t('admin.opensHint')}
              type="datetime-local"
              value={values.registrationOpensAt}
              onChange={set('registrationOpensAt')}
              error={errorText('registrationOpensAt')}
            />
            <TextField
              label={t('admin.closesAt')}
              hint={t('admin.closesHint')}
              type="datetime-local"
              value={values.registrationClosesAt}
              onChange={set('registrationClosesAt')}
              error={errorText('registrationClosesAt')}
            />
          </div>
        </Section>
        <Section title={t('admin.squadSection')} text={t('admin.squadSectionText')}>
          <Switch
            label={t('admin.mixedSchools')}
            hint={t('admin.mixedSchoolsHint')}
            checked={values.mixedSchools}
            onChange={(mixedSchools) => setValues({ ...values, mixedSchools })}
          />
        </Section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
        <Outcome message={message} />
        <button type="submit" disabled={busy} className={cn(adminButton(), 'ms-auto min-w-32')}>
          {busy ? t('common.saving') : t('common.save')}
        </button>
      </div>
    </form>
  )
}
