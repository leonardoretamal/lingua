import { expect, test } from '@playwright/test'

test('la pantalla de repasos responde', async ({ page }) => {
  await page.goto('/repasos')

  await expect(
    page.getByText('No tienes repasos pendientes').or(page.getByText('Repaso del día')),
  ).toBeVisible()
})
