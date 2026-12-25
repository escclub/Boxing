import path from 'node:path'
import { defineConfig } from 'vitest/config'
import { TEST_DATABASE_URL } from './tests/database.mjs'

const alias = {
  '@': import.meta.dirname,
  // This package only exists to break browser bundles; outside Next.js it throws.
  'server-only': path.join(import.meta.dirname, 'tests/empty.ts'),
}

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
          // Any accidental query fails instead of reaching a real database.
          env: { DATABASE_URL: 'postgresql://none:none@localhost:1/none' },
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'db',
          include: ['tests/db/**/*.test.ts'],
          globalSetup: './tests/db/global-setup.ts',
          // All files share one database.
          fileParallelism: false,
          env: { DATABASE_URL: TEST_DATABASE_URL },
        },
      },
    ],
  },
})
