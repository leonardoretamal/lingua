import { expect, test } from '@playwright/test'

test('el chat de la lección cierra con veredicto de IA @ia', async ({ page }) => {
  await page.goto('/lecciones/supervivencia-chat')

  if (page.url().includes('/panel')) {
    test.skip(true, 'lección bloqueada para el usuario E2E')
    return
  }

  const entrada = page.getByLabel('Tu respuesta en coreano')
  await expect(entrada).toBeVisible({ timeout: 90_000 })

  for (let intento = 0; intento < 6; intento += 1) {
    await entrada.fill('안녕하세요 저는 한국어를 배워요')
    await page.getByRole('button', { name: 'Enviar respuesta' }).click()
  }

  await page.getByRole('button', { name: 'Terminar y pedir veredicto' }).click()
  await expect(page.getByText(/Chat aprobado|Chat reprobado/)).toBeVisible({ timeout: 90_000 })
})
