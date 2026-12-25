import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['en', 'fr', 'ar'],
  defaultLocale: 'en',
  // English keeps the plain addresses; French and Arabic live under /fr and /ar.
  localePrefix: 'as-needed',
})

export type Locale = (typeof routing.locales)[number]

export const localeNames: Record<Locale, string> = { en: 'English', fr: 'Français', ar: 'العربية' }

export const directionOf = (locale: string) => (locale === 'ar' ? 'rtl' : 'ltr')

export const isLocale = (value: unknown): value is Locale =>
  (routing.locales as readonly unknown[]).includes(value)
