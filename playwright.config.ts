import { defineConfig, devices } from '@playwright/test'
import { E2E_URL } from './tests/database.mjs'

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.spec.ts',
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: E2E_URL,
    // The browser that is already on Windows, so nothing has to be downloaded. Set E2E_BROWSER=chrome to use Chrome.
    ...devices['Desktop Edge'],
    channel: process.env.CI ? undefined : (process.env.E2E_BROWSER ?? 'msedge'),
    trace: 'retain-on-failure',
    actionTimeout: 10_000,
    // Keeps the 3D ball still, which makes runs steadier.
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'node tests/e2e/server.mjs',
    url: `${E2E_URL}/api/clubs`,
    timeout: 240_000,
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
