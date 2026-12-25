'use client'

import { useState } from 'react'
import { useAction } from '@/components/admin/use-action'
import { TextField } from '@/components/register/form-controls'
import { buttonClass, Notice } from '@/components/ui/form'
import { useRouter } from '@/i18n/navigation'
import { deleteTeamAction } from '@/lib/admin/actions'

export function DeleteTeam({ id, name, players }: { id: string; name: string; players: number }) {
  const { t, busy, message, run } = useAction()
  const router = useRouter()
  const [typed, setTyped] = useState('')
  const [reason, setReason] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (await run(() => deleteTeamAction(id, typed, reason))) router.push('/admin')
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-destructive p-5">
      <p>{t('admin.deleteTeamText', { count: players })}</p>
      <TextField
        label={t('admin.deleteTeamConfirm')}
        hint={name}
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
      <TextField
        label={t('fields.reason')}
        hint={t('fields.reasonHint')}
        maxLength={500}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {message?.tone === 'bad' && <Notice tone="bad">{message.text}</Notice>}
      <button type="submit" disabled={busy || typed.trim() !== name} className={buttonClass('danger')}>
        {t('admin.deleteTeamButton')}
      </button>
    </form>
  )
}
