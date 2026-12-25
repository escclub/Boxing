import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'
import { E2E_DATABASE_URL, E2E_OUTBOX } from '../database.mjs'

export const PASSWORD = 'correct horse battery'

export interface Person {
  name: string
  displayName: string
  email: string
}

interface SavedEmail {
  to: string
  subject: string
  text: string
  html: string
}

function emailsTo(address: string): SavedEmail[] {
  if (!existsSync(E2E_OUTBOX)) return []
  return readdirSync(E2E_OUTBOX)
    .filter((name) => name.endsWith(`-${address}.json`))
    .sort()
    .map((name) => JSON.parse(readFileSync(path.join(E2E_OUTBOX, name), 'utf8')))
}

/** Waits until this address has received `count` emails and returns the last one. */
export async function email(address: string, count = 1): Promise<SavedEmail & { link: string }> {
  await expect.poll(() => emailsTo(address).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(count)
  const last = emailsTo(address).at(-1)!
  return { ...last, link: last.text.match(/https?:\/\/\S+/)![0] }
}

export async function fillSignUp(page: Page, person: Person) {
  await page.goto('/sign-up')
  await page.getByLabel('Full name').fill(person.name)
  await page.getByLabel('Display name').fill(person.displayName)
  await page.getByLabel('School email').fill(person.email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
}

export async function signUp(page: Page, person: Person) {
  await fillSignUp(page, person)
  await expect(page.getByText(`We sent a link to ${person.email}`)).toBeVisible()
  await page.goto((await email(person.email)).link)
  await expect(page.getByRole('heading', { name: 'Email verified' })).toBeVisible()
}

export async function signIn(page: Page, address: string, password = PASSWORD) {
  await page.getByLabel('School email').fill(address)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()
}

export function makeAdmin(address: string) {
  return execFileSync(process.execPath, ['scripts/make-admin.mjs', address], {
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    encoding: 'utf8',
  })
}
