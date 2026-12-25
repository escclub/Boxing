'use client'

import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useConfirm } from '@/components/admin/confirm'
import { Switch } from '@/components/admin/switch'
import { adminButton, Outcome } from '@/components/admin/ui'
import { useAction } from '@/components/admin/use-action'
import { TextField } from '@/components/register/form-controls'
import { useFieldErrors } from '@/components/use-field-errors'
import { deleteSchoolAction, saveSchoolAction } from '@/lib/admin/actions'
import type { School } from '@/lib/schools'

const blank = { name: '', domains: '', teamSlots: '1', active: true }

export function SchoolEditor({ school }: { school: School | null }) {
  const { t, busy, errors, message, run } = useAction()
  const errorText = useFieldErrors(errors)
  const [ask, dialog] = useConfirm()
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
  const remove = async () => {
    if (!school) return
    const sure = await ask({
      title: t('admin.deleteSchoolTitle', { name: school.name }),
      text: t('admin.deleteSchoolConfirm'),
      confirm: t('admin.deleteSchool'),
      danger: true,
    })
    if (sure) void run(() => deleteSchoolAction(school.id))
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
      <Switch
        label={t('admin.active')}
        checked={values.active}
        onChange={(active) => setValues({ ...values, active })}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={adminButton()}>
          {busy ? t('common.saving') : school ? t('common.save') : t('admin.addSchool')}
        </button>
        {school && (
          <button type="button" disabled={busy} onClick={() => void remove()} className={adminButton('outline')}>
            <Trash2 className="size-4 text-destructive" aria-hidden="true" />
            {t('admin.deleteSchool')}
          </button>
        )}
        <Outcome message={message} />
      </div>
      {dialog}
    </form>
  )
}
