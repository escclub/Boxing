import 'server-only'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import nodemailer, { type Transporter } from 'nodemailer'

export interface Email {
  to: string
  subject: string
  html: string
  text: string
}

let transport: Transporter | undefined

/**
 * Sends through any SMTP provider (SMTP_URL and EMAIL_FROM). Without one, a
 * development server saves emails as files in .private/outbox instead.
 */
export async function sendEmail(email: Email) {
  const { SMTP_URL, EMAIL_FROM, EMAIL_OUTBOX_DIR } = process.env

  if (SMTP_URL && EMAIL_FROM) {
    transport ??= nodemailer.createTransport(SMTP_URL)
    await transport.sendMail({ from: EMAIL_FROM, ...email })
    return
  }

  const outbox = EMAIL_OUTBOX_DIR || (process.env.NODE_ENV === 'production' ? null : '.private/outbox')
  if (!outbox) {
    throw new Error('Email is not set up: SMTP_URL and EMAIL_FROM are missing.')
  }
  const directory = path.resolve(/* turbopackIgnore: true */ outbox)
  await mkdir(directory, { recursive: true })
  const file = path.join(directory, `${Date.now()}-${email.to.replace(/[^a-z0-9.@-]/gi, '_')}.json`)
  await writeFile(file, JSON.stringify(email, null, 2))
  console.info(`Email saved to ${file}`)
}
