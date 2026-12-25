export function assertLocalDatabase(url: string): void
export function runMigrations(url: string): Promise<void>
export function startPostgres(options: {
  dir: string
  port: number
  database: string
  fresh?: boolean
}): Promise<{ url: string; stop: () => Promise<void> }>
