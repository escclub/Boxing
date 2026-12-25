import 'server-only'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { eq } from 'drizzle-orm'
import { PASSWORD_MAX, PASSWORD_MIN, domainOf, signUpSchema } from '@/lib/account-schema'
import { inBackground } from '@/lib/background'
import {
  sendExistingAccountNotice,
  sendPasswordResetLink,
  sendVerificationLink,
} from '@/lib/email/templates'
import { clientAddress, secondsUntilAllowed, type Limit } from '@/lib/rate-limit'
import { activeSchools, readSchools } from '@/lib/schools'
import { appUrl, authBaseUrl } from '@/lib/urls'
import { db } from '@/src/db'
import { accounts, sessions, users, verifications } from '@/src/db/schema'

const minutes = (count: number) => count * 60

/**
 * Everyone on the campus Wi-Fi can share one address, so network limits are
 * generous and the strict limits follow the email that is being tried.
 */
const LIMITS: Record<string, { network: Limit; email: Limit }> = {
  '/sign-in/email': {
    network: { max: 200, windowSeconds: minutes(10) },
    email: { max: 10, windowSeconds: minutes(10) },
  },
  '/sign-up/email': {
    network: { max: 200, windowSeconds: minutes(10) },
    email: { max: 5, windowSeconds: minutes(60) },
  },
  '/request-password-reset': {
    network: { max: 60, windowSeconds: minutes(10) },
    email: { max: 5, windowSeconds: minutes(60) },
  },
  '/send-verification-email': {
    network: { max: 100, windowSeconds: minutes(10) },
    email: { max: 5, windowSeconds: minutes(60) },
  },
}

async function enforceLimits(path: string, email: unknown, headers: Headers) {
  const limits = LIMITS[path]
  if (!limits) return
  const network = clientAddress(headers)
  const address = typeof email === 'string' ? email.trim().toLowerCase() : ''
  // Sign-in counts per email and network, so a stranger cannot lock someone out from elsewhere.
  const subject = path === '/sign-in/email' ? `${address}|${network}` : address
  const waits = [
    await secondsUntilAllowed(`net:${path}`, network, limits.network),
    await secondsUntilAllowed(`mail:${path}`, subject, limits.email),
  ]
  if (waits.some((wait) => wait !== null)) {
    throw new APIError('TOO_MANY_REQUESTS', { code: 'TOO_MANY_ATTEMPTS', message: 'Too many attempts.' })
  }
}

async function checkSignUp(body: unknown) {
  const parsed = signUpSchema.safeParse(body)
  if (!parsed.success) {
    throw new APIError('BAD_REQUEST', { code: 'INVALID_FIELDS', message: 'Invalid fields.' })
  }
  const domains = activeSchools(await readSchools()).flatMap((school) => school.domains)
  if (!domains.includes(domainOf(parsed.data.email))) {
    throw new APIError('BAD_REQUEST', { code: 'EMAIL_DOMAIN', message: 'This email domain is not allowed.' })
  }
}

export const auth = betterAuth({
  baseURL: authBaseUrl(),
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
    transaction: true,
  }),
  advanced: { database: { generateId: 'uuid' } },
  user: {
    additionalFields: {
      displayName: { type: 'string', required: true },
      locale: { type: 'string', required: false, defaultValue: 'en' },
      // Never accepted from the browser.
      role: { type: 'string', required: false, defaultValue: 'participant', input: false },
      blockedAt: { type: 'date', required: false, input: false },
    },
  },
  session: { expiresIn: minutes(60) * 24 * 30 },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => inBackground(() => sendPasswordResetLink(user, url)),
    // The reset link was opened from the inbox, so the address is proven.
    onPasswordReset: async ({ user }) => {
      if (!user.emailVerified) {
        await db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id))
      }
    },
    // The page gives the same answer for new and known emails, so the owner learns it here.
    onExistingUserSignUp: async ({ user }) =>
      inBackground(() => sendExistingAccountNotice(user, appUrl('/forgot-password', user as { locale?: string }))),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: minutes(60) * 24,
    sendVerificationEmail: async ({ user, url }) => inBackground(() => sendVerificationLink(user, url)),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            ...signUpSchema.pick({ name: true, displayName: true, locale: true }).parse(user),
          },
        }),
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await db.query.users.findFirst({
            where: eq(users.id, session.userId),
            columns: { blockedAt: true },
          })
          if (user?.blockedAt) {
            throw new APIError('FORBIDDEN', { code: 'ACCOUNT_BLOCKED', message: 'This account is blocked.' })
          }
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      await enforceLimits(ctx.path, ctx.body?.email, ctx.headers ?? new Headers())
      if (ctx.path === '/sign-up/email') await checkSignUp(ctx.body)
    }),
  },
  // Our own limits above follow the email as well as the network.
  rateLimit: { enabled: false },
  // Names appear on registrations, so only an admin may change them later.
  disabledPaths: ['/update-user', '/change-email', '/delete-user'],
  telemetry: { enabled: false },
})
