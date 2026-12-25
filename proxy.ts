import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

/** Picks the language. Access rules are not decided here; see lib/session.ts. */
export default createMiddleware(routing)

export const config = {
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
}
