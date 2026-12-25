'use client'

import { Globe } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { getPathname, usePathname } from '@/i18n/navigation'
import { localeNames, routing, type Locale } from '@/i18n/routing'

export function LanguageSwitch() {
  const t = useTranslations('common')
  const locale = useLocale()
  const pathname = usePathname()

  const change = (next: Locale) => {
    // Remembered by the proxy, which would otherwise send the visitor back.
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; SameSite=Lax`
    // A full page load, so a form with unsaved changes can warn first.
    window.location.assign(getPathname({ href: pathname, locale: next }) + window.location.search)
  }

  return (
    <label className="relative inline-flex h-11 items-center gap-2 rounded-full border border-border px-3 text-sm hover:border-accent">
      <Globe className="size-4 text-accent" aria-hidden="true" />
      <span className="sr-only">{t('language')}</span>
      <select
        value={locale}
        onChange={(event) => change(event.target.value as Locale)}
        className="cursor-pointer appearance-none bg-transparent font-medium [&>option]:bg-card"
      >
        {routing.locales.map((code) => (
          <option key={code} value={code} lang={code}>
            {localeNames[code]}
          </option>
        ))}
      </select>
    </label>
  )
}
