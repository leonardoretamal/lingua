import { expect, test } from '@playwright/test'

test('gramática carga y filtra por nivel', async ({ page }) => {
  await page.goto('/gramatica')

  await expect(page.getByRole('heading', { name: 'Gramática' })).toBeVisible()

  const todos = page.getByRole('button', { name: 'Todos' })
  await expect(todos).toHaveAttribute('aria-pressed', 'true')

  const nivelA1 = page.getByRole('button', { name: 'A1', exact: true })
  await nivelA1.click()
  await expect(nivelA1).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/nivel=A1/)
})
