'use client'

import { useAction } from '@/components/admin/use-action'
import { buttonClass } from '@/components/ui/form'
import { setBlockedAction, setRoleAction, verifyUserAction } from '@/lib/admin/actions'
import type { Role } from '@/lib/session'
import { cn } from '@/lib/utils'

const roles: Role[] = ['participant', 'annotator', 'admin']

export function UserControls({
  id,
  name,
  role,
  verified,
  blocked,
  isSelf,
}: {
  id: string
  name: string
  role: Role
  verified: boolean
  blocked: boolean
  isSelf: boolean
}) {
  const { t, busy, message, run } = useAction()

  const changeRole = (next: Role) => {
    if (next === 'admin' && !window.confirm(t('admin.adminConfirm', { name }))) return
    void run(() => setRoleAction(id, next))
  }
  const toggleBlock = () => {
    if (!blocked && !window.confirm(t('admin.blockConfirm', { name }))) return
    void run(() => setBlockedAction(id, !blocked))
  }

  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap items-center gap-2">
        {!verified && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => verifyUserAction(id))}
            className={buttonClass('outline', 'small')}
          >
            {t('admin.verify')}
          </button>
        )}
        <select
          aria-label={t('admin.roleOf', { name })}
          value={role}
          disabled={busy || isSelf}
          onChange={(event) => changeRole(event.target.value as Role)}
          className="h-11 rounded-xl border border-input bg-background px-3 disabled:opacity-60"
        >
          {roles.map((option) => (
            <option key={option} value={option}>
              {t(`admin.${option}`)}
            </option>
          ))}
        </select>
        {!isSelf && (
          <button
            type="button"
            disabled={busy}
            onClick={toggleBlock}
            className={buttonClass(blocked ? 'outline' : 'danger', 'small')}
          >
            {blocked ? t('admin.unblock') : t('admin.block')}
          </button>
        )}
      </div>
      <p role="status" className={cn('text-sm empty:hidden', message?.tone === 'bad' ? 'text-[#ff8a8c]' : 'text-accent')}>
        {message?.text}
      </p>
    </div>
  )
}
