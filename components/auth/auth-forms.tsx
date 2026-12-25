'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { TextField } from '@/components/register/form-controls'
import { buttonClass, Notice } from '@/components/ui/form'
import { useFieldErrors } from '@/components/use-field-errors'
import { getPathname, Link } from '@/i18n/navigation'
import {
  emailSchema,
  issuesToErrors,
  passwordSchema,
  signUpSchema,
  type FieldErrors,
} from '@/lib/account-schema'
import { authClient } from '@/lib/auth-client'

type Message = { tone: 'good' | 'bad'; text: string } | null

const cardClass = 'flex flex-col gap-5 rounded-3xl border border-border bg-card/80 p-5 sm:p-8'
const linkClass = 'text-accent underline-offset-4 hover:underline'

/** Shared handling of a Better Auth call: one at a time, and a clear message when it fails. */
function useAuthCall() {
  const t = useTranslations()
  const formRef = useRef<HTMLFormElement>(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<Message>(null)
  const errorText = useFieldErrors(errors)

  const showErrors = (next: FieldErrors) => {
    setErrors(next)
    setMessage({ tone: 'bad', text: t('results.check_fields') })
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }

  const textFor = (code: string | undefined, status: number) => {
    if (code === 'INVALID_EMAIL_OR_PASSWORD') return t('auth.wrongLogin')
    if (code === 'EMAIL_NOT_VERIFIED') return t('auth.notVerified')
    if (code === 'ACCOUNT_BLOCKED') return t('auth.blocked')
    if (status === 429) return t('results.too_many_attempts')
    return t('auth.failed')
  }

  /** Returns null on success, otherwise the error code. */
  const call = async (
    request: () => Promise<{ error: { code?: string; status: number } | null }>,
  ): Promise<string | null> => {
    setBusy(true)
    setErrors({})
    setMessage(null)
    try {
      const { error } = await request()
      if (!error) return null
      if (error.code === 'EMAIL_DOMAIN') showErrors({ email: 'emailDomain' })
      else setMessage({ tone: 'bad', text: textFor(error.code, error.status) })
      return error.code ?? 'UNKNOWN'
    } catch {
      setMessage({ tone: 'bad', text: t('common.networkError') })
      return 'NETWORK'
    } finally {
      setBusy(false)
    }
  }

  return { t, formRef, busy, errorText, message, setMessage, showErrors, call }
}

function Status({ message }: { message: Message }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </div>
  )
}

function useVerifiedUrl() {
  return getPathname({ href: '/verified', locale: useLocale() })
}

function ResendLink({ email }: { email: string }) {
  const callbackURL = useVerifiedUrl()
  const { t, busy, message, setMessage, call } = useAuthCall()
  const resend = async () => {
    const failed = await call(() => authClient.sendVerificationEmail({ email, callbackURL }))
    if (!failed) setMessage({ tone: 'good', text: t('auth.resent') })
  }
  return (
    <div className="flex flex-col gap-4">
      <Status message={message} />
      <button type="button" onClick={resend} disabled={busy} className={buttonClass('outline')}>
        {busy ? t('auth.working') : t('auth.resend')}
      </button>
    </div>
  )
}

export function SignInForm({ next }: { next: string }) {
  const locale = useLocale()
  const { t, formRef, busy, errorText, message, showErrors, call } = useAuthCall()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [unverified, setUnverified] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setUnverified(false)
    const address = emailSchema.safeParse(email)
    if (!address.success) return showErrors({ email: 'email' })
    const failed = await call(() => authClient.signIn.email({ email: address.data, password }))
    // A full page load, so the menu shows the account.
    if (!failed) window.location.assign(getPathname({ href: next, locale }))
    setUnverified(failed === 'EMAIL_NOT_VERIFIED')
  }

  return (
    <div className="flex flex-col gap-6">
      <form ref={formRef} onSubmit={submit} noValidate className={cardClass}>
        <TextField
          label={t('fields.email')}
          type="email"
          autoComplete="username"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errorText('email')}
        />
        <TextField
          label={t('fields.password')}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Status message={message} />
        <button type="submit" disabled={busy} className={buttonClass()}>
          {busy ? t('auth.working') : t('auth.signInButton')}
        </button>
        <Link href="/forgot-password" className={linkClass}>
          {t('auth.forgotLink')}
        </Link>
      </form>
      {unverified && <ResendLink email={email} />}
      <p>
        {t('auth.noAccount')}{' '}
        <Link href="/sign-up" className={linkClass}>
          {t('auth.signUpButton')}
        </Link>
      </p>
    </div>
  )
}

export function SignUpForm({ domains }: { domains: string[] }) {
  const locale = useLocale()
  const callbackURL = useVerifiedUrl()
  const { t, formRef, busy, errorText, message, showErrors, call } = useAuthCall()
  const [values, setValues] = useState({ name: '', displayName: '', email: '', password: '' })
  const [sentTo, setSentTo] = useState<string | null>(null)
  const set = (field: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [field]: event.target.value }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = signUpSchema.safeParse({ ...values, locale })
    if (!parsed.success) return showErrors(issuesToErrors(parsed.error.issues))
    const failed = await call(() => authClient.signUp.email({ ...parsed.data, callbackURL }))
    if (!failed) setSentTo(parsed.data.email)
  }

  if (sentTo) {
    return (
      <div className={cardClass} role="status">
        <h2 className="font-display text-3xl font-bold uppercase leading-none">
          {t('auth.checkInboxTitle')} {t('auth.checkInboxTitleAccent')}
        </h2>
        <p className="leading-relaxed">{t('auth.checkInboxText', { email: sentTo })}</p>
        <ResendLink email={sentTo} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <form ref={formRef} onSubmit={submit} noValidate className={cardClass}>
        <TextField
          label={t('fields.fullName')}
          autoComplete="name"
          value={values.name}
          onChange={set('name')}
          error={errorText('name')}
        />
        <TextField
          label={t('fields.displayName')}
          hint={t('fields.displayNameHint')}
          autoComplete="nickname"
          value={values.displayName}
          onChange={set('displayName')}
          error={errorText('displayName')}
        />
        <TextField
          label={t('fields.email')}
          // The two invisible marks keep the @ in front inside Arabic text.
          hint={t('fields.emailHint', { domains: domains.map((domain) => `\u2066@${domain}\u2069`).join(', ') })}
          type="email"
          autoComplete="username"
          dir="ltr"
          value={values.email}
          onChange={set('email')}
          error={errorText('email')}
        />
        <TextField
          label={t('fields.password')}
          hint={t('fields.passwordHint')}
          type="password"
          autoComplete="new-password"
          dir="ltr"
          value={values.password}
          onChange={set('password')}
          error={errorText('password')}
        />
        <Status message={message} />
        <button type="submit" disabled={busy} className={buttonClass()}>
          {busy ? t('auth.working') : t('auth.signUpButton')}
        </button>
      </form>
      <p>
        {t('auth.haveAccount')}{' '}
        <Link href="/sign-in" className={linkClass}>
          {t('auth.signInButton')}
        </Link>
      </p>
    </div>
  )
}

export function ForgotPasswordForm() {
  const redirectTo = getPathname({ href: '/reset-password', locale: useLocale() })
  const { t, formRef, busy, errorText, message, setMessage, showErrors, call } = useAuthCall()
  const [email, setEmail] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const address = emailSchema.safeParse(email)
    if (!address.success) return showErrors({ email: 'email' })
    const failed = await call(() => authClient.requestPasswordReset({ email: address.data, redirectTo }))
    if (!failed) setMessage({ tone: 'good', text: t('auth.forgotDone') })
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className={cardClass}>
      <TextField
        label={t('fields.email')}
        type="email"
        autoComplete="username"
        dir="ltr"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errorText('email')}
      />
      <Status message={message} />
      <button type="submit" disabled={busy} className={buttonClass()}>
        {busy ? t('auth.working') : t('auth.forgotButton')}
      </button>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const { t, formRef, busy, errorText, message, showErrors, call } = useAuthCall()
  const [password, setPassword] = useState('')
  const [state, setState] = useState<'form' | 'done' | 'invalid'>(token ? 'form' : 'invalid')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!passwordSchema.safeParse(password).success) return showErrors({ password: 'password' })
    const failed = await call(() => authClient.resetPassword({ newPassword: password, token: token! }))
    if (!failed) setState('done')
    if (failed === 'INVALID_TOKEN') setState('invalid')
  }

  if (state !== 'form') {
    const done = state === 'done'
    return (
      <div className={cardClass} role="status">
        <p className="leading-relaxed">{done ? t('auth.resetDone') : t('auth.resetInvalid')}</p>
        <Link href={done ? '/sign-in' : '/forgot-password'} className={buttonClass()}>
          {done ? t('auth.signInButton') : t('auth.requestNewLink')}
        </Link>
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className={cardClass}>
      <TextField
        label={t('fields.newPassword')}
        hint={t('fields.passwordHint')}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={errorText('password')}
      />
      <Status message={message} />
      <button type="submit" disabled={busy} className={buttonClass()}>
        {busy ? t('auth.working') : t('auth.resetButton')}
      </button>
    </form>
  )
}
