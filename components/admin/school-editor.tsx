'use client'

import { useState } from 'react'
import { useAction } from '@/components/admin/use-action'
import { TextField } from '@/components/register/form-controls'
import { buttonClass, Notice } from '@/components/ui/form'
import { useFieldErrors } from '@/components/use-field-errors'
import { deleteSchoolAction, saveSchoolAction } from '@/lib/admin/actions'
import type { School } from '@/lib/schools'

const blank = { name: '', domains: '', teamSlots: '1', active: true }

export function SchoolEditor({ school }: { school: School | null }) {
  const { t, busy, errors, message, run } = useAction()
  const errorText = useFieldErrors(errors)
  const [values, setValues] = useState(
    school
      ? {
          name: school.name,
          domains: school.domains.join(', '),
          teamSlots: String(school.teamSlots),
          active: school.active,
        }
      : blank,
  )

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if ((await run(() => saveSchoolAction(school?.id ?? null, values))) && !school) setValues(blank)
  }
  const remove = () => {
    if (school && window.confirm(t('admin.deleteSchoolConfirm', { name: school.name }))) {
      void run(() => deleteSchoolAction(school.id))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('admin.schoolName')}
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
          error={errorText('name')}
        />
        <TextField
          label={t('admin.teamSlots')}
          hint={t('admin.teamSlotsHint')}
          type="number"
          min={1}
          max={6}
          value={values.teamSlots}
          onChange={(event) => setValues({ ...values, teamSlots: event.target.value })}
          error={errorText('teamSlots')}
        />
        <TextField
          label={t('admin.domains')}
          hint={t('admin.domainsHint')}
          dir="ltr"
          autoComplete="off"
          placeholder="ensia.edu.dz"
          value={values.domains}
          onChange={(event) => setValues({ ...values, domains: event.target.value })}
          error={errorText('domains')}
          className="sm:col-span-2"
        />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={values.active}
          onChange={(event) => setValues({ ...values, active: event.target.checked })}
          className="size-5 accent-[#59c2ff]"
        />
        {t('admin.active')}
      </label>
      <div aria-live="polite" className="empty:hidden">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={buttonClass()}>
          {busy ? t('common.saving') : school ? t('common.save') : t('admin.addSchool')}
        </button>
        {school && (
          <button type="button" disabled={busy} onClick={remove} className={buttonClass('danger')}>
            {t('admin.deleteSchool')}
          </button>
        )}
      </div>
    </form>
  )
}
