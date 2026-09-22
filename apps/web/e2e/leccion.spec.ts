import { expect, test } from '@playwright/test'

test('la lección avanza por las fases y corrige un ejercicio offline', async ({ page }) => {
  await page.goto('/lecciones/alfabeto-1-vocales')

  await expect(page.getByText('Ejercicio 1 de 13')).toBeVisible()

  for (let paso = 1; paso <= 6; paso += 1) {
    await page.getByRole('button', { name: 'Continuar' }).click()
    await expect(page.getByText(`Ejercicio ${paso + 1} de 13`)).toBeVisible()
  }

  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Comprobar' }).click()
  await expect(page.getByRole('status')).toBeVisible()

  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText('Ejercicio 8 de 13')).toBeVisible()
})
