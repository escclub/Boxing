import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { unzip } from '../unzip'
import { email, fillSignUp, makeAdmin, PASSWORD, signIn, signUp } from './helpers'

// One story, in order: each step uses what the step before left behind.
test.describe.configure({ mode: 'serial' })

const admin = { name: 'Admin Person', displayName: 'boss', email: 'admin@ensia.edu.dz' }
const leader = { name: 'Leader Person', displayName: 'captain', email: 'leader@ensia.edu.dz' }
const stranger = { name: 'Other Person', displayName: 'other', email: 'other@ensia.edu.dz' }

let adminPage: Page
let leaderPage: Page
let strangerPage: Page

test.beforeAll(async ({ browser }) => {
  const open = async () => (await browser.newContext()).newPage()
  ;[adminPage, leaderPage, strangerPage] = await Promise.all([open(), open(), open()])
})

test.afterAll(async () => {
  await Promise.all([adminPage, leaderPage, strangerPage].map((page) => page.context().close()))
})

test('an account needs a school email and a verified address', async () => {
  const page = leaderPage
  await fillSignUp(page, { ...leader, email: 'leader@gmail.com' })
  await expect(page.getByText('Use a school email')).toBeVisible()

  await fillSignUp(page, leader)
  await expect(page.getByText(`We sent a link to ${leader.email}`)).toBeVisible()

  await page.goto('/team')
  await expect(page).toHaveURL('/sign-in?next=%2Fteam')
  await signIn(page, leader.email)
  await expect(page.getByText('Your email is not verified yet')).toBeVisible()

  const { link, subject } = await email(leader.email)
  expect(subject).toContain('Verify your email')
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Email verified' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
})

test('signing up again does not reveal that the account exists', async () => {
  await fillSignUp(strangerPage, leader)
  await expect(strangerPage.getByText(`We sent a link to ${leader.email}`)).toBeVisible()
  await expect.poll(async () => (await email(leader.email)).subject).toContain('already have an account')
})

test('registration stays closed until an admin opens it', async () => {
  await leaderPage.goto('/register')
  await expect(leaderPage.getByText('Registration is not open yet')).toBeVisible()

  await signUp(adminPage, admin)
  await adminPage.goto('/admin')
  await expect(adminPage.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  expect(makeAdmin(admin.email)).toContain('is now an admin on localhost')

  await adminPage.goto('/admin/settings')
  await expect(adminPage.getByText('closed, no date set')).toBeVisible()
  await adminPage.getByLabel('Registration opens').fill('2026-01-01T09:00')
  await adminPage.getByLabel('Registration closes').fill('2025-01-01T09:00')
  await adminPage.getByRole('button', { name: 'Save' }).click()
  await expect(adminPage.getByText('The closing date must come after').first()).toBeVisible()
  await adminPage.getByLabel('Registration closes').fill('2099-01-01T09:00')
  await adminPage.getByRole('button', { name: 'Save' }).click()
  await expect(adminPage.getByText('Registration is now: open')).toBeVisible()
})

test('a leader saves a draft, comes back, fixes mistakes and submits', async () => {
  const page = leaderPage
  await page.goto('/register')
  await expect(page.getByLabel('Full name').first()).toHaveValue(leader.name)
  await expect(page.getByLabel('School email').first()).toHaveAttribute('readonly')

  await page.getByLabel('Team name').fill('The Falcons')
  await page.getByLabel('Leader phone number').fill('0550123456')
  for (let index = 0; index < 6; index++) {
    if (index > 0) {
      await page.getByLabel('Full name').nth(index).fill(`Squad Member ${index}`)
      await page.getByLabel('School email').nth(index).fill(`member${index}@ensia.edu.dz`)
    }
    await page.getByLabel('Student ID').nth(index).fill(`SID-90${index}`)
  }
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText('Draft saved')).toBeVisible()

  await page.goto('/team')
  await page.getByRole('link', { name: 'Finish your registration' }).click()
  await expect(page.getByLabel('Team name')).toHaveValue('The Falcons')
  await expect(page.getByLabel('Student ID').nth(5)).toHaveValue('SID-905')

  await page.getByLabel('Student ID').nth(5).fill('sid-904')
  await page.getByRole('button', { name: 'Submit team' }).click()
  await expect(page.getByText('Please check the highlighted fields')).toBeVisible()
  await expect(page.getByLabel('Student ID').nth(5)).toBeFocused()
  await expect(page.getByLabel('Student ID').nth(5)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Put the clubs in your order, or confirm the order shown.')).toBeVisible()

  await page.getByLabel('Student ID').nth(5).fill('SID-905')
  await page.getByRole('button', { name: 'Move Liverpool up' }).click()
  await expect(page.getByText('Order confirmed')).toBeVisible()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Submit team' }).click()

  await expect(page).toHaveURL('/team?submitted=1')
  await expect(page.getByText('Your team is submitted')).toBeVisible()
  await expect.poll(async () => (await email(leader.email)).subject).toContain('The Falcons')

  await page.goto('/register')
  await expect(page).toHaveURL('/team')
})

test('a leader changes the team before the deadline', async () => {
  const page = leaderPage
  await page.getByLabel('Full name').nth(1).fill('Renamed Member')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Your changes are saved')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Full name').nth(1)).toHaveValue('Renamed Member')
})

test('an admin decides whether a team may mix schools', async () => {
  await adminPage.goto('/admin/schools')
  const editor = adminPage.locator('form').filter({ has: adminPage.getByRole('button', { name: 'Add a school' }) })
  await editor.getByLabel('School name').fill('ESI')
  await editor.getByLabel('Email domains').fill('esi.dz')
  await editor.getByRole('button', { name: 'Add a school' }).click()
  await expect(adminPage.getByText('esi.dz').first()).toBeVisible()

  const setMixing = async (on: boolean) => {
    await adminPage.goto('/admin/settings')
    const toggle = adminPage.getByRole('switch', { name: 'Allow teams with players from different schools' })
    await expect(toggle).toBeChecked({ checked: !on })
    await adminPage.getByText('Allow teams with players from different schools').click()
    await adminPage.getByRole('button', { name: 'Save' }).click()
    await expect(adminPage.getByText('Saved').first()).toBeVisible()
    await adminPage.reload()
    await expect(toggle).toBeChecked({ checked: on })
  }
  const page = leaderPage
  const change = async () => {
    await page.getByLabel('School email').nth(4).fill('member4@esi.dz')
    await page.getByRole('button', { name: 'Save changes' }).click()
  }

  await setMixing(false)
  await page.reload()
  await expect(page.getByText("All players must be from the team's school.")).toBeVisible()
  await change()
  await expect(page.getByText("This email is not from the team's school.")).toBeVisible()

  await setMixing(true)
  await page.reload()
  await expect(page.getByText('Players may come from different schools.')).toBeVisible()
  await change()
  await expect(page.getByText('Your changes are saved')).toBeVisible()
})

test('the admin search follows the typing, without a button', async () => {
  const page = adminPage
  await page.goto('/admin')
  const search = page.getByLabel('Team, player, email, ID or phone')
  const team = page.getByRole('link', { name: 'The Falcons' })
  await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0)

  // Slower than the pause, so the list updates between letters: nothing typed may be lost.
  await search.pressSequentially('nobody here', { delay: 300 })
  await expect(page.getByText('Nothing matches')).toBeVisible()
  await expect(search).toHaveValue('nobody here')
  await expect(search).toBeFocused()
  await expect(page).toHaveURL('/admin?q=nobody+here')

  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(team).toBeVisible()
  await expect(search).toHaveValue('')
  await expect(page).toHaveURL('/admin')

  await page.getByLabel('Status').selectOption('rejected')
  await expect(page.getByText('Nothing matches')).toBeVisible()
  await page.getByLabel('Status').selectOption('submitted')
  await expect(team).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Status')).toHaveValue('submitted')

  // The menu link drops the filters, and the fields follow.
  await page.getByRole('navigation').getByRole('link', { name: 'Registrations' }).click()
  await expect(page).toHaveURL('/admin')
  await expect(page.getByLabel('Status')).toHaveValue('')

  await page.goto('/admin/users')
  await page.getByLabel('Name or email').pressSequentially('captain@nowhere')
  await expect(page.getByText('Nothing matches')).toBeVisible()
  await page.getByLabel('Name or email').fill(leader.email)
  await expect(page.getByRole('listitem').filter({ hasText: leader.email })).toBeVisible()
})

test('an admin finds, corrects and exports the team', async () => {
  const page = adminPage
  await page.goto('/admin?q=sid-903')
  await page.getByRole('link', { name: 'The Falcons' }).click()
  await expect(page.getByText('member3@ensia.edu.dz')).toBeVisible()

  await page.getByText('Edit this team').click()
  await page.getByLabel('Full name').nth(2).fill('Corrected Member')
  await page.getByLabel('Reason for the change (optional)').first().fill('Spelling')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Your changes are saved')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Corrected Member' }).first()).toBeVisible()

  await page.goto('/admin')
  const [csv] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download all details (.csv)' }).click(),
  ])
  expect(csv.suggestedFilename()).toMatch(/^registrations-.*\.csv$/)
  const lines = readFileSync(await csv.path(), 'utf8').trim().split('\r\n')
  expect(lines).toHaveLength(1 + 6)
  expect(lines[0]).toContain('Full name,School email,Student ID,Player school,Leader phone,Club choice 1')
  expect(lines[1]).toMatch(/^The Falcons,submitted,ENSIA,6,1,Leader,Leader Person,leader@ensia\.edu\.dz,SID-900,ENSIA,0550123456,/)
  expect(lines[5]).toMatch(/^The Falcons,submitted,ENSIA,6,5,Player,Squad Member 4,member4@esi\.dz,SID-904,ESI,0550123456,/)

  // A download follows what is typed, even straight after typing.
  await page.getByLabel('Team, player, email, ID or phone').fill('nobody')
  const [empty] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download all details (.csv)' }).click(),
  ])
  expect(readFileSync(await empty.path(), 'utf8').trim().split('\r\n')).toHaveLength(1)
  await page.getByRole('button', { name: 'Clear filters' }).click()

  const [sheet] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Same for Excel (.xlsx)' }).click(),
  ])
  expect(sheet.suggestedFilename()).toMatch(/^registrations-.*\.xlsx$/)
  const content = Object.values(unzip(readFileSync(await sheet.path()))).join('\n')
  for (const text of ['The Falcons', 'Corrected Member', 'SID-905', 'member5@ensia.edu.dz', '0550123456']) {
    expect(content).toContain(text)
  }
  const [list] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download emails (.txt)' }).click(),
  ])
  expect(readFileSync(await list.path(), 'utf8').trim().split('\r\n')).toHaveLength(6)

  await page.goto('/admin/audit')
  await expect(page.getByText('downloaded the email list')).toBeVisible()
  await expect(page.getByText('Reason: Spelling')).toBeVisible()
})

test('visitors and other leaders cannot reach admin pages or private details', async ({ playwright, baseURL }) => {
  await signUp(strangerPage, stranger)
  await strangerPage.goto('/team')
  await expect(strangerPage.getByText('You have not submitted a team')).toBeVisible()

  const visitor = await playwright.request.newContext({ baseURL })
  const secrets = [leader.email, 'member1@ensia.edu.dz', 'SID-90', '0550123456', 'Renamed Member', leader.name]
  for (const request of [visitor, strangerPage.request]) {
    for (const url of ['/api/admin/export/csv', '/api/admin/export/xlsx', '/api/admin/export/txt']) {
      expect((await request.get(url)).status(), url).toBe(404)
    }
    for (const url of [
      '/', '/fr', '/ar', '/register', '/sign-in', '/sign-up', '/team', '/api/clubs',
      '/admin', '/admin/users', '/admin/schools', '/admin/settings', '/admin/audit', '/admin?q=falcons',
    ]) {
      const body = await (await request.get(url)).text()
      for (const secret of secrets) expect(body, `${url} shows ${secret}`).not.toContain(secret)
    }
  }
  await visitor.dispose()

  // Opening /ar made the site remember Arabic for this visitor.
  await strangerPage.context().addCookies([{ name: 'NEXT_LOCALE', value: 'en', url: baseURL! }])
  await strangerPage.goto('/admin/users')
  await expect(strangerPage.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

test('changing role or skipping verification through the API is refused', async () => {
  const headers = { origin: new URL(strangerPage.url()).origin }
  const update = await strangerPage.request.post('/api/auth/update-user', { headers, data: { name: 'X', role: 'admin' } })
  expect(update.ok()).toBe(false)
  const fresh = 'sneaky@ensia.edu.dz'
  await strangerPage.request.post('/api/auth/sign-up/email', {
    headers,
    data: { name: 'Sneaky One', displayName: 'sneaky', email: fresh, password: PASSWORD, role: 'admin', emailVerified: true },
  })
  await adminPage.goto(`/admin/users?q=${fresh}`)
  const row = adminPage.getByRole('listitem').filter({ hasText: fresh })
  // Either the account was refused, or it exists without any extra rights.
  if (await row.count()) {
    await expect(row.getByRole('combobox')).toHaveValue('participant')
    await expect(row.getByText('Email not verified')).toBeVisible()
  }
})

test('a forgotten password can be replaced once', async () => {
  const page = await strangerPage.context().newPage()
  await page.goto('/forgot-password')
  await page.getByLabel('School email').fill(stranger.email)
  await page.getByRole('button', { name: 'Send the link' }).click()
  await expect(page.getByText('a link is on its way')).toBeVisible()
  await expect.poll(async () => (await email(stranger.email)).subject).toContain('Reset your password')
  const { link } = await email(stranger.email)

  await page.goto(link)
  await page.getByLabel('New password').fill('a brand new password')
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.getByText('Your password is changed')).toBeVisible()

  await page.goto('/sign-in?next=https://evil.example')
  await signIn(page, stranger.email)
  await expect(page.getByText('Wrong email or password')).toBeVisible()
  await signIn(page, stranger.email, 'a brand new password')
  await expect(page).toHaveURL('/team')

  await page.goto(link)
  await expect(page.getByText('expired or was already used')).toBeVisible()
  await page.close()
})

test('a blocked account is signed out and stays out', async () => {
  await adminPage.goto(`/admin/users?q=${stranger.email}`)
  adminPage.once('dialog', (dialog) => dialog.accept())
  await adminPage.getByRole('button', { name: 'Block', exact: true }).click()
  await expect(adminPage.getByRole('button', { name: 'Unblock' })).toBeVisible()

  await strangerPage.goto('/team')
  await expect(strangerPage).toHaveURL(/\/sign-in/)
  await signIn(strangerPage, stranger.email, 'a brand new password')
  await expect(strangerPage.getByText('This account is blocked')).toBeVisible()
})

test('after the deadline only an admin can change the squad', async () => {
  await adminPage.goto('/admin/settings')
  await adminPage.getByLabel('Registration closes').fill('2026-01-02T09:00')
  await adminPage.getByRole('button', { name: 'Save' }).click()
  await expect(adminPage.getByText('Registration is now: closed')).toBeVisible()

  // The leader still has the form open from before the deadline.
  await leaderPage.getByLabel('Full name').nth(1).fill('Too Late')
  await leaderPage.getByRole('button', { name: 'Save changes' }).click()
  await expect(leaderPage.getByText('Registration is not open')).toBeVisible()
  await leaderPage.reload()
  await expect(leaderPage.getByText('The deadline has passed')).toBeVisible()
  await expect(leaderPage.getByText('Renamed Member')).toBeVisible()
  await expect(leaderPage.getByRole('button', { name: 'Save changes' })).toHaveCount(0)
})

test('an admin deletes a team by typing its name', async () => {
  await adminPage.goto('/admin')
  await adminPage.getByRole('link', { name: 'The Falcons' }).click()
  await adminPage.getByText('Delete this team').click()
  const button = adminPage.getByRole('button', { name: 'Delete team' })
  await expect(button).toBeDisabled()
  await adminPage.getByLabel('Type the team name to confirm').fill('The Falcons')
  await button.click()
  await expect(adminPage).toHaveURL('/admin')
  await expect(adminPage.getByText('Nothing matches')).toBeVisible()
})
