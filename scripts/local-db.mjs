// npm run db:dev — a private database on this computer, kept in .private/postgres.
import { startPostgres } from './postgres.mjs'

const port = Number(process.env.LOCAL_DB_PORT ?? 55433)
const { url, stop } = await startPostgres({
  dir: '.private/postgres',
  port,
  database: 'league',
})

console.log(`Local database is running and up to date.

Put these lines in .env.local:
DATABASE_URL=${url}
DATABASE_URL_UNPOOLED=${url}

Press Ctrl+C to stop it. Your data stays in .private/postgres.`)

let stopping = false
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    if (stopping) return
    stopping = true
    await stop()
    process.exit(0)
  })
}
setInterval(() => {}, 1 << 30)
