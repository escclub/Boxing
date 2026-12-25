'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

function remaining(target: string) {
  const ms = Math.max(0, new Date(target).getTime() - Date.now())
  const s = Math.floor(ms / 1000)
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

/** Only rendered when `event.kickoffAt` is configured. */
export function KickoffCountdown({ target }: { target: string }) {
  const t = useTranslations('home')
  const [time, setTime] = useState<ReturnType<typeof remaining> | null>(null)

  useEffect(() => {
    setTime(remaining(target))
    const id = setInterval(() => setTime(remaining(target)), 1000)
    return () => clearInterval(id)
  }, [target])

  if (!time) return null
  return (
    <dl className="flex gap-4" aria-label={t('countdown')}>
      {(Object.entries(time) as [keyof typeof time, number][]).map(([unit, value]) => (
        <div key={unit} className="text-center">
          <dt className="sr-only">{t(unit)}</dt>
          <dd className="font-display text-4xl font-bold tabular-nums">{String(value).padStart(2, '0')}</dd>
          <p aria-hidden="true" className="text-xs uppercase tracking-widest text-muted-foreground">
            {t(unit)}
          </p>
        </div>
      ))}
    </dl>
  )
}
