// Started by Playwright: an empty local database, then a production build of the site.
import { spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { startPostgres } from '../../scripts/postgres.mjs'
import {
  E2E_DATABASE_NAME,
  E2E_DATABASE_PORT,
  E2E_DATABASE_URL,
  E2E_OUTBOX,
  E2E_PORT,
  E2E_URL,
} from '../database.mjs'

const env = {
  ...process.env,
  DATABASE_URL: E2E_DATABASE_URL,
  DATABASE_URL_UNPOOLED: E2E_DATABASE_URL,
  BETTER_AUTH_SECRET: 'only-for-tests-on-this-computer-0123456789',
  BETTER_AUTH_URL: E2E_URL,
  EMAIL_OUTBOX_DIR: E2E_OUTBOX,
  // Emails are saved as files, never sent.
  SMTP_URL: '',
  EMAIL_FROM: '',
  NEXT_TELEMETRY_DISABLED: '1',
}
const next = (...args) =>
  spawn(process.execPath, ['node_modules/next/dist/bin/next', ...args], { env, stdio: 'inherit' })
const finished = (child) => new Promise((resolve) => child.on('exit', resolve))

rmSync(E2E_OUTBOX, { recursive: true, force: true })
const [database, buildCode] = await Promise.all([
  startPostgres({
    dir: '.private/postgres-e2e',
    port: E2E_DATABASE_PORT,
    database: E2E_DATABASE_NAME,
    fresh: true,
  }),
  // E2E_SKIP_BUILD=1 reuses the last build, for when only the tests changed.
  process.env.E2E_SKIP_BUILD ? 0 : finished(next('build')),
])
if (buildCode !== 0) {
  await database.stop()
  process.exit(1)
}
// Settings and schools remembered from an earlier run would not match the empty database.
rmSync('.next/cache/fetch-cache', { recursive: true, force: true })
const server = next('start', '-p', String(E2E_PORT))
const stop = async () => {
  server.kill()
  await database.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
await finished(server)
await database.stop()
