export const TIME_ZONE = 'Africa/Algiers'

/** Algeria keeps UTC+1 all year. */
const OFFSET = '+01:00'

/** Algeria writes dates with 0-9 digits, also in Arabic. */
const DATE_LOCALES: Record<string, string> = {
  en: 'en-GB',
  fr: 'fr-FR',
  ar: 'ar-DZ-u-nu-latn',
}

export function formatDateTime(value: string | Date, locale: string) {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? 'en-GB', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: TIME_ZONE,
  }).format(new Date(value))
}

export function formatTime(value: string | Date, locale: string) {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? 'en-GB', {
    timeStyle: 'short',
    timeZone: TIME_ZONE,
  }).format(new Date(value))
}

export function formatDate(value: string | Date, locale: string) {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? 'en-GB', {
    dateStyle: 'long',
    timeZone: TIME_ZONE,
  }).format(new Date(value))
}

/** Value of a datetime-local input ("2027-01-02T18:00"), read as Algiers time. */
export function algiersInputToIso(value: string): string | null {
  if (!value) return null
  const date = new Date(`${value.slice(0, 16)}:00${OFFSET}`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function isoToAlgiersInput(iso: string | null): string {
  if (!iso) return ''
  return new Date(new Date(iso).getTime() + 60 * 60 * 1000).toISOString().slice(0, 16)
}
