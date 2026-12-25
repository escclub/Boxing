import { z } from 'zod'
import { routing } from '@/i18n/routing'

const oneLine = (value: string) => value.trim().replace(/\s+/g, ' ')

export const fullNameSchema = z
  .string()
  .transform(oneLine)
  .pipe(z.string().min(2, 'fullName').max(100, 'tooLong'))

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('email').max(255, 'tooLong'))

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const passwordSchema = z.string().min(PASSWORD_MIN, 'password').max(PASSWORD_MAX, 'tooLong')

export const signUpSchema = z.object({
  name: fullNameSchema,
  displayName: z
    .string()
    .transform(oneLine)
    .pipe(z.string().min(2, 'displayName').max(30, 'displayName')),
  email: emailSchema,
  password: passwordSchema,
  locale: z.enum(routing.locales).catch(routing.defaultLocale),
})

export const domainOf = (email: string) => email.split('@')[1]?.toLowerCase() ?? ''

/** Field path to error code, e.g. { 'players.2.email': 'emailTaken' }. */
export type FieldErrors = Record<string, string>

export function issuesToErrors(issues: readonly z.core.$ZodIssue[]): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of issues) errors[issue.path.join('.')] ??= issue.message
  return errors
}
