import { expect, test } from '@playwright/test'

import { CLAVE_E2E, CORREO_E2E } from './constantes'

test.use({ storageState: { cookies: [], origins: [] } })

test('el inicio de sesión lleva al panel con el mapa de recorrido', async ({ page }) => {
  await page.goto('/panel')
  await expect(page).toHaveURL(/\/iniciar-sesion/)

  await page.getByLabel('Correo').fill(CORREO_E2E)
  await page.getByLabel('Contraseña', { exact: true }).fill(CLAVE_E2E)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page).toHaveURL(/\/panel/)
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()
  await expect(page.getByText('Avance del nivel')).toBeVisible()
  await expect(page.locator('a[href^="/lecciones/"]').first()).toBeVisible()
})
