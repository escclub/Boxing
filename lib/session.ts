import 'server-only'
import { getLocale } from 'next-intl/server'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { redirect } from '@/i18n/navigation'
import { auth } from '@/lib/auth'
import type { userRoleEnum } from '@/src/db/schema'

export type Role = (typeof userRoleEnum.enumValues)[number]

export interface CurrentUser {
  id: string
  name: string
  displayName: string
  email: string
  role: Role
  locale: string
}

/** The signed-in, verified and not blocked account, or null. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.blockedAt || !session.user.emailVerified) return null
  const { id, name, displayName, email, role, locale } = session.user
  return { id, name, displayName, email, role: role as Role, locale: locale ?? 'en' }
})

/** For pages: sends visitors to the sign-in page and brings them back afterwards. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (user) return user
  return redirect({
    href: { pathname: '/sign-in', query: { next: returnTo } },
    locale: await getLocale(),
  })
}

/** For admin pages: everyone else sees "page not found". */
export async function requireAdmin(returnTo = '/admin'): Promise<CurrentUser> {
  const user = await requireUser(returnTo)
  if (user.role !== 'admin') notFound()
  return user
}

/** For server actions and exports, which can be called without opening the page first. */
export async function currentAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser()
  return user?.role === 'admin' ? user : null
}
