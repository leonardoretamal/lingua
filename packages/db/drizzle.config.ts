import { existsSync } from 'node:fs'

import { defineConfig } from 'drizzle-kit'

const rutaEnv = new URL('../../.env', import.meta.url)

if (existsSync(rutaEnv)) {
  process.loadEnvFile(rutaEnv)
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/esquema/index.ts',
  out: './migrations',
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
})
