import { expect, test } from '@playwright/test'

test('a profile made in the settings is the one the signs take', async ({
  page
}) => {
  await page.goto('/placas')
  await page.getByRole('link', { name: /Escolher perfil/ }).click()
  await page.getByRole('button', { name: 'Novo perfil' }).click()
  await page.getByLabel('Nome', { exact: true }).fill('Ana')
  await page.getByRole('button', { name: 'Salvar perfil' }).click()

  await expect(page.getByRole('radio', { name: 'Ana' })).toBeChecked()

  await page.getByRole('link', { name: 'Placas' }).click()
  await expect(page.getByRole('link', { name: /Perfil: Ana/ })).toBeVisible()
})
