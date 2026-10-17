import { expect, test } from '@playwright/test'

test('el panel muestra el total de lecciones y los niveles con contenido', async ({ page }) => {
  await page.goto('/panel')

  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()

  await expect(page.getByText(/de 320 lecciones/).first()).toBeVisible()

  const mapa = page.locator('[aria-labelledby="mapa-recorrido"]')
  await expect(mapa.getByText('A0', { exact: true }).first()).toBeVisible()
  await expect(mapa.getByText('C2', { exact: true }).first()).toBeVisible()
})
