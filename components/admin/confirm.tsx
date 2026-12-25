'use client'

import { AlertDialog } from '@base-ui/react/alert-dialog'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { adminButton } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

interface Question {
  title: string
  text: string
  confirm: string
  danger?: boolean
}

/**
 * Asks before something that is hard to undo:
 *   const [ask, dialog] = useConfirm()
 *   if (await ask({ … })) …
 * Render `dialog` anywhere in the component.
 */
export function useConfirm() {
  const t = useTranslations('admin')
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState<Question | null>(null)
  const answer = useRef<((yes: boolean) => void) | null>(null)

  const ask = (next: Question) =>
    new Promise<boolean>((resolve) => {
      answer.current = resolve
      setQuestion(next)
      setOpen(true)
    })
  const close = (yes: boolean) => {
    setOpen(false)
    answer.current?.(yes)
    answer.current = null
  }

  const dialog = (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && close(false)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[80] bg-[#02060f]/75 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <AlertDialog.Popup className="admin fixed inset-x-4 bottom-4 z-[80] mx-auto max-w-md rounded-2xl border border-input bg-popover p-6 text-foreground shadow-[0_24px_64px_rgb(0_0_0/0.6)] outline-none transition-[translate,opacity] duration-150 data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none sm:bottom-auto sm:top-[28svh]">
          <AlertDialog.Title className="break-words text-lg font-semibold">{question?.title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 leading-relaxed text-muted-foreground">
            {question?.text}
          </AlertDialog.Description>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialog.Close className={cn(adminButton('outline'), 'bg-transparent')}>{t('cancel')}</AlertDialog.Close>
            <button
              type="button"
              onClick={() => close(true)}
              className={adminButton(question?.danger ? 'danger' : 'primary')}
            >
              {question?.confirm}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
  return [ask, dialog] as const
}
