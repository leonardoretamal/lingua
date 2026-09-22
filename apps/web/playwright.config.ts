import { join } from 'node:path'

import { defineConfig, devices } from '@playwright/test'

import { DIRECTORIO_E2E, RUTA_ESTADO } from './e2e/constantes'

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  outputDir: join(DIRECTORIO_E2E, 'resultados'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: join(DIRECTORIO_E2E, 'reporte') }]],
  use: {
    baseURL: 'http://localhost:3000',
    storageState: RUTA_ESTADO,
    actionTimeout: 30_000,
    navigationTimeout: 90_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
