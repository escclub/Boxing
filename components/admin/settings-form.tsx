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
  initial: { leagueName: string; registrationOpensAt: string; registrationClosesAt: string }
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
      <div aria-live="polite" className="empty:hidden">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
      <button type="submit" disabled={busy} className={buttonClass()}>
        {busy ? t('common.saving') : t('common.save')}
      </button>
    </form>
  )
}
