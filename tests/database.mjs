/** A throwaway database on this computer, emptied at the start of every run. */
export const TEST_DATABASE_PORT = 55434
export const TEST_DATABASE_NAME = 'league_test'
export const TEST_DATABASE_URL = `postgresql://postgres:postgres@localhost:${TEST_DATABASE_PORT}/${TEST_DATABASE_NAME}`

/** The browser tests use their own, so both kinds of test can run at the same time. */
export const E2E_DATABASE_PORT = 55435
export const E2E_DATABASE_NAME = 'league_e2e'
export const E2E_DATABASE_URL = `postgresql://postgres:postgres@localhost:${E2E_DATABASE_PORT}/${E2E_DATABASE_NAME}`
export const E2E_OUTBOX = '.private/outbox-e2e'
export const E2E_PORT = 3100
export const E2E_URL = `http://localhost:${E2E_PORT}`
