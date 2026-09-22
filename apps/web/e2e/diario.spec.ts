import { expect, test } from '@playwright/test'

test('el diario corrige la frase con IA @ia', async ({ page }) => {
  await page.goto('/diario')

  const caja = page.getByPlaceholder('오늘은...')
  const tarjeta = page.getByText('Tu frase de hoy')

  await expect(caja.or(tarjeta).first()).toBeVisible({ timeout: 30_000 })

  if (await caja.isVisible()) {
    await caja.fill('오늘은 한국어를 공부해요')
    await page.getByRole('button', { name: 'Corregir mi frase' }).click()
  }

  await expect(tarjeta).toBeVisible({ timeout: 90_000 })
})
