import 'server-only'
import { createTranslator } from 'next-intl'
import { messagesByLocale } from '@/i18n/messages'
import { directionOf, isLocale, type Locale } from '@/i18n/routing'
import { getSettings } from '@/lib/settings'
import { sendEmail } from './send'

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

interface Content {
  subject: string
  greeting: string
  paragraphs: string[]
  button?: { label: string; url: string }
  footer: string
}

export function renderEmail(locale: Locale, content: Content) {
  const { subject, greeting, paragraphs, button, footer } = content
  const p = (text: string) => `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`
  const html = `<!doctype html>
<html lang="${locale}" dir="${directionOf(locale)}">
<body style="margin:0;padding:24px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0a1a33">
<div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border-radius:12px">
<h1 style="margin:0 0 20px;font-size:22px;line-height:1.3">${escapeHtml(subject)}</h1>
${[greeting, ...paragraphs].map(p).join('\n')}
${
  button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 24px;background:#243a75;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:bold">${escapeHtml(button.label)}</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#5a6b85;word-break:break-all" dir="ltr">${escapeHtml(button.url)}</p>`
    : ''
}
<p style="margin:24px 0 0;font-size:13px;color:#5a6b85">${escapeHtml(footer)}</p>
</div>
</body>
</html>`
  const text = [greeting, ...paragraphs, button && `${button.label}: ${button.url}`, footer]
    .filter(Boolean)
    .join('\n\n')
  return { subject, html, text }
}

interface Recipient {
  email: string
  name: string
  locale?: string | null
}

type Kind = 'verify' | 'reset' | 'existing' | 'submitted'

async function send(kind: Kind, to: Recipient, url: string, values: Record<string, string> = {}) {
  const locale: Locale = isLocale(to.locale) ? to.locale : 'en'
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: 'emails' })
  const { leagueName } = await getSettings()
  const all = { league: leagueName, team: '', count: '', ...values }
  await sendEmail({
    to: to.email,
    ...renderEmail(locale, {
      subject: t(`${kind}.subject`, all),
      greeting: t('greeting', { name: to.name }),
      paragraphs: [t(`${kind}.body`, all), t(`${kind}.note`, all)],
      button: { label: t(`${kind}.button`), url },
      footer: t('footer', { league: leagueName }),
    }),
  })
}

export const sendVerificationLink = (to: Recipient, url: string) => send('verify', to, url)
export const sendPasswordResetLink = (to: Recipient, url: string) => send('reset', to, url)
export const sendExistingAccountNotice = (to: Recipient, url: string) => send('existing', to, url)
export const sendTeamSubmitted = (to: Recipient, url: string, team: string, count: number) =>
  send('submitted', to, url, { team, count: String(count) })
