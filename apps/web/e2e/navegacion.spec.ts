import { expect, test } from '@playwright/test'

test('estadísticas y ajustes cargan', async ({ page }) => {
  await page.goto('/estadisticas')
  await expect(page.getByRole('heading', { name: 'Estadísticas' })).toBeVisible()

  await page.goto('/ajustes')
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
})
