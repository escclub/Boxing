'use client'

import { Menu } from '@base-ui/react/menu'
import { BadgeCheck, Ban, CircleCheck, Ellipsis } from 'lucide-react'
import { useConfirm } from '@/components/admin/confirm'
import { AdminSelect } from '@/components/admin/select'
import { adminButton, popupClass, popupItemClass } from '@/components/admin/ui'
import { useAction } from '@/components/admin/use-action'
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
  const [ask, dialog] = useConfirm()

  const changeRole = async (next: Role) => {
    if (next === role) return
    const sure =
      next !== 'admin' ||
      (await ask({
        title: t('admin.adminTitle', { name }),
        text: t('admin.adminConfirm'),
        confirm: t('admin.adminButton'),
      }))
    if (sure) void run(() => setRoleAction(id, next))
  }
  const toggleBlock = async () => {
    const sure =
      blocked ||
      (await ask({
        title: t('admin.blockTitle', { name }),
        text: t('admin.blockConfirm'),
        confirm: t('admin.block'),
        danger: true,
      }))
    if (sure) void run(() => setBlockedAction(id, !blocked))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <AdminSelect
          label={t('admin.roleOf', { name })}
          labelHidden
          value={role}
          disabled={busy || isSelf}
          onValueChange={(next) => void changeRole(next as Role)}
          options={roles.map((option) => ({
            value: option,
            label: t(`admin.${option}`),
            hint: t(`admin.roleHint.${option}`),
          }))}
          className="flex-1 lg:w-44"
        />
        {/* An admin cannot block themselves, so there is nothing to offer on their own row. */}
        {!isSelf && (
          <Menu.Root>
            <Menu.Trigger
              aria-label={t('admin.moreFor', { name })}
              disabled={busy}
              className={cn(adminButton('ghost', 'icon'), 'size-11 lg:size-11')}
            >
              <Ellipsis className="size-5" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end" sideOffset={6} collisionPadding={12} className="admin z-[70] outline-none">
                <Menu.Popup className={cn(popupClass, 'min-w-52')}>
                  {!verified && (
                    <Menu.Item onClick={() => void run(() => verifyUserAction(id))} className={popupItemClass}>
                      <BadgeCheck className="size-4 text-accent" aria-hidden="true" />
                      {t('admin.verify')}
                    </Menu.Item>
                  )}
                  <Menu.Item onClick={() => void toggleBlock()} className={popupItemClass}>
                    {blocked ? (
                      <CircleCheck className="size-4 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Ban className="size-4 text-destructive" aria-hidden="true" />
                    )}
                    {blocked ? t('admin.unblock') : t('admin.block')}
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        )}
        {isSelf && <span aria-hidden="true" className="hidden size-11 lg:block" />}
      </div>
      <p role="status" className={cn('text-sm empty:hidden', message?.tone === 'bad' ? 'text-destructive' : 'text-accent')}>
        {message?.text}
      </p>
      {dialog}
    </div>
  )
}
