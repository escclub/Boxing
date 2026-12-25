'use client'

import { useState } from 'react'
import { useAction } from '@/components/admin/use-action'
import { TextField } from '@/components/register/form-controls'
import { buttonClass, Notice } from '@/components/ui/form'
import { useFieldErrors } from '@/components/use-field-errors'
import { saveSettingsAction } from '@/lib/admin/actions'

export function SettingsForm({
  initial,
}: {
  initial: { leagueName: string; registrationOpensAt: string; registrationClosesAt: string; mixedSchools: boolean }
}) {
  const { t, busy, errors, message, run } = useAction()
  const errorText = useFieldErrors(errors)
  const [values, setValues] = useState(initial)
  const set = (field: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues({ ...values, [field]: event.target.value })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    void run(() => saveSettingsAction(values))
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 sm:p-8"
    >
      <TextField
        label={t('admin.leagueName')}
        value={values.leagueName}
        onChange={set('leagueName')}
        error={errorText('leagueName')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t('admin.opensAt')}
          hint={t('admin.algiersTime')}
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
      <label className="relative flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          checked={values.mixedSchools}
          onChange={(event) => setValues({ ...values, mixedSchools: event.target.checked })}
          aria-describedby="mixed-schools-hint"
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full border border-foreground/40 bg-background transition-colors after:absolute after:start-1 after:top-1 after:size-[1.125rem] after:rounded-full after:bg-muted-foreground after:transition-all peer-checked:border-accent peer-checked:bg-accent peer-checked:after:start-6 peer-checked:after:bg-accent-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent"
        />
        <span>
          <span className="font-semibold">{t('admin.mixedSchools')}</span>
          <span id="mixed-schools-hint" className="mt-1 block text-sm text-muted-foreground">
            {t('admin.mixedSchoolsHint')}
          </span>
        </span>
      </label>
      <div aria-live="polite" className="empty:hidden">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
      <button type="submit" disabled={busy} className={buttonClass()}>
        {busy ? t('common.saving') : t('common.save')}
      </button>
    </form>
  )
}
