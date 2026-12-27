import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

const LOCAL_TEST_DATABASE_URL = 'postgresql://astro:astro@127.0.0.1:5432/astro_test'

export default defineConfig({
  resolve: {
    alias: {
      '@src': resolve(import.meta.dirname, '../src'),
    },
  },
  test: {
    environment: 'node',
    globalSetup: resolve(import.meta.dirname, '../tests/db/migrateTestDatabase.ts'),
    include: ['tests/**/*.test.ts'],
    env: {
      TEST_DATABASE_URL: process.env['TEST_DATABASE_URL'] ?? LOCAL_TEST_DATABASE_URL,
    },
  },
})
