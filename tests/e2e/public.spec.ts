import { expect, test } from '@playwright/test'

const pages = ['/', '/register', '/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/nowhere']
const languages = [
  { prefix: '', lang: 'en', dir: 'ltr' },
  { prefix: '/fr', lang: 'fr', dir: 'ltr' },
  { prefix: '/ar', lang: 'ar', dir: 'rtl' },
]

for (const { prefix, lang, dir } of languages) {
  test(`${lang}: every public page loads and fits phones, tablets and laptops`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(String(error)))
    page.on('console', (message) => {
      // The browser reports our own "page not found" answer as an error; that one is expected.
      if (message.type() === 'error' && !/status of 404/.test(message.text())) problems.push(message.text())
    })
    for (const path of pages) {
      const response = await page.goto(prefix + (path === '/' && prefix ? '' : path))
      expect(response!.status(), path).toBe(path === '/nowhere' ? 404 : 200)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('html')).toHaveAttribute('dir', dir)
      await expect(page.locator('h1')).toHaveCount(1)
      for (const width of [360, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(extra, `${path} is too wide at ${width}px`).toBeLessThanOrEqual(0)
      }
    }
    expect(problems).toEqual([])
  })
}

test('the home page carries the league name, logo and slogan', async ({ page }) => {
  for (const path of ['/', '/fr', '/ar']) {
    await page.goto(path)
    await expect(page).toHaveTitle(/^Campus League \|/)
    await expect(page.locator('main').getByText("It's more than a League, It's Campus!")).toBeVisible()
    await expect(page.locator('header a svg').first()).toBeVisible()
  }
  for (const icon of ['link[rel="icon"]', 'link[rel="apple-touch-icon"]']) {
    const href = await page.locator(icon).getAttribute('href')
    expect((await page.request.get(href!)).ok(), icon).toBe(true)
  }
})

test('the language switch keeps the visitor on the same page', async ({ page }) => {
  await page.goto('/sign-up')
  await page.getByLabel('Language').selectOption('Français')
  await expect(page).toHaveURL('/fr/sign-up')
  await page.getByLabel('Langue').selectOption('العربية')
  await expect(page).toHaveURL('/ar/sign-up')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.getByLabel('اللغة').selectOption('English')
  await expect(page).toHaveURL('/sign-up')
})
