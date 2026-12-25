'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { buttonClass } from '@/components/ui/form'

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations('errors')
  useEffect(() => console.error(error), [error])
  return (
    <main className="mx-auto min-h-[70svh] max-w-xl px-5 pb-24 pt-32">
      <h1 className="font-display text-5xl font-extrabold uppercase">
        {t('crashTitle')} {t('crashTitleAccent')}
      </h1>
      <p className="mb-8 mt-5 text-lg text-muted-foreground">{t('crashText')}</p>
      <button type="button" onClick={() => retry()} className={buttonClass()}>
        {t('tryAgain')}
      </button>
    </main>
  )
}
