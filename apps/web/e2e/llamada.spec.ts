import { expect, test } from '@playwright/test'

test('la pantalla de llamada carga y ofrece colgar @ia', async ({ page }) => {
  await page.goto('/lecciones/supervivencia-llamada')

  if (page.url().includes('/panel')) {
    test.skip(true, 'lección bloqueada para el usuario E2E')
    return
  }

  // La llamada conduce la conversación por voz y el arnés no configura un
  // dispositivo de audio falso, así que no se intenta completarla: solo se
  // comprueba que la pantalla carga y que el control para colgar está presente.
  const colgar = page
    .getByRole('link', { name: 'Colgar' })
    .or(page.getByRole('button', { name: /^Colgar/ }))

  await expect(colgar.first()).toBeVisible({ timeout: 90_000 })
})
