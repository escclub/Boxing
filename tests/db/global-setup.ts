import { startPostgres } from '../../scripts/postgres.mjs'
import { TEST_DATABASE_NAME, TEST_DATABASE_PORT } from '../database.mjs'

export default async function setup() {
  const { stop } = await startPostgres({
    dir: '.private/postgres-test',
    port: TEST_DATABASE_PORT,
    database: TEST_DATABASE_NAME,
    fresh: true,
  })
  return stop
}
