'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { FieldErrors } from '@/lib/account-schema'
import type { Result } from '@/lib/result'

/** Runs an admin action, one at a time, and keeps its outcome for display. */
export function useAction() {
  const t = useTranslations()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null)

  const run = async (action: () => Promise<Result>): Promise<boolean> => {
    setBusy(true)
    setMessage(null)
    try {
      const result = await action()
      setErrors(result.ok ? {} : (result.errors ?? {}))
      setMessage(
        result.ok
          ? { tone: 'good', text: t('common.saved') }
          : { tone: 'bad', text: t(`results.${result.code}`) },
      )
      return result.ok
    } catch {
      setMessage({ tone: 'bad', text: t('common.networkError') })
      return false
    } finally {
      setBusy(false)
    }
  }

  return { t, busy, errors, message, run }
}
