// Starts a throwaway or local Postgres for development and tests. Never touches Neon.
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/** Refuses any database that is not on this computer. */
export function assertLocalDatabase(url) {
  if (!LOCAL_HOSTS.has(new URL(url).hostname)) {
    throw new Error('This command only runs against a database on this computer.')
  }
}

/** `fresh` empties the database first. The server files are kept, because creating them is slow. */
export async function startPostgres({ dir, port, database, fresh = false }) {
  const databaseDir = path.resolve(dir)
  mkdirSync(path.dirname(databaseDir), { recursive: true })
  const server = new EmbeddedPostgres({
    databaseDir,
    port,
    user: 'postgres',
    password: 'postgres',
    persistent: true,
    // Same text rules as Neon, so accents and Arabic names behave the same on Windows.
    initdbFlags: ['--encoding=UTF8', '--locale=C', '--locale-provider=builtin', '--builtin-locale=C.UTF-8'],
    onLog: () => {},
    onError: (message) => message && console.error(String(message)),
  })
  if (!existsSync(path.join(databaseDir, 'PG_VERSION'))) await server.initialise()
  await server.start()

  const url = `postgresql://postgres:postgres@localhost:${port}/${database}`
  const client = server.getPgClient()
  await client.connect()
  if (fresh) await client.query(`drop database if exists "${database}" with (force)`)
  const { rowCount } = await client.query('select 1 from pg_database where datname = $1', [database])
  await client.end()
  if (!rowCount) await server.createDatabase(database)

  await runMigrations(url)
  return { url, stop: () => server.stop() }
}

export async function runMigrations(url) {
  assertLocalDatabase(url)
  const pool = new pg.Pool({ connectionString: url })
  try {
    await migrate(drizzle(pool), { migrationsFolder: path.resolve('drizzle') })
  } finally {
    await pool.end()
  }
}
