import { isLocale, routing } from '@/i18n/routing'

/** Public address of the site, used in emails. */
function siteUrl(): string | null {
  const { BETTER_AUTH_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env
  if (BETTER_AUTH_URL) return BETTER_AUTH_URL.replace(/\/+$/, '')
  if (VERCEL_PROJECT_PRODUCTION_URL) return `https://${VERCEL_PROJECT_PRODUCTION_URL}`
  return null
}

/**
 * A live site must know its own address: guessing it from the request would let
 * an attacker put their address in a password reset email.
 */
export function authBaseUrl() {
  const url = siteUrl()
  if (url) return url
  if (process.env.NODE_ENV === 'production') {
    if (process.env.NEXT_PHASE === 'phase-production-build') return 'http://localhost:3000'
    throw new Error('BETTER_AUTH_URL is not set.')
  }
  // Development: this computer, and phones on the same Wi-Fi.
  return {
    allowedHosts: ['localhost:*', '127.0.0.1:*', '192.168.*.*:*'],
    protocol: 'http' as const,
    fallback: 'http://localhost:3000',
  }
}

export function appUrl(path: string, user?: { locale?: string | null }) {
  const locale = isLocale(user?.locale) ? user.locale : routing.defaultLocale
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`
  return `${siteUrl() ?? 'http://localhost:3000'}${prefix}${path}`
}
