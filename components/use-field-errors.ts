'use client'

import { useTranslations } from 'next-intl'
import type { FieldErrors } from '@/lib/account-schema'

/** Turns an error code such as "emailTaken" into a sentence in the visitor's language. */
export function useFieldErrors(errors: FieldErrors) {
  const t = useTranslations('fieldErrors')
  return (path: string): string | undefined => {
    const code = errors[path]
    if (!code) return undefined
    return t.has(code as never) ? t(code as never) : t('invalid')
  }
}
