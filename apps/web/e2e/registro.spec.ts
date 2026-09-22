import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('el registro crea la cuenta y entra al panel', async ({ page }) => {
  const correo = `e2e-registro-${Date.now()}@yopmail.com`

  await page.goto('/registro')
  await page.getByLabel('Nombre').fill('Prueba E2E')
  await page.getByLabel('Correo').fill(correo)
  await page.getByLabel('Contraseña', { exact: true }).fill('prueba12345')
  await page.getByLabel('Confirmar contraseña').fill('prueba12345')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  await expect(page).toHaveURL(/\/panel/)
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()
})
