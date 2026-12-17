import { expect, test } from '@playwright/test'

import { getTestCode } from './codes'

test('scans a product into the signs and prints them', async ({ page }) => {
  test.slow()
  const code = getTestCode(Date.now())
  const description = `Placa ${code}`

  await page.goto('/placas')
  const codeField = page.getByLabel('Bipe ou digite o código')
  await codeField.fill(code)
  await codeField.press('Enter')
  await page.getByRole('button', { name: 'Cadastrar produto' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  await dialog.getByLabel('Descrição', { exact: true }).fill(description)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  const sign = page.getByRole('listitem', { name: description })
  await expect(sign).toBeVisible()
  await expect(codeField).toBeFocused()
  await sign.getByLabel(`Preço de ${description} (R$)`).fill('12,90')
  await expect(
    page.getByRole('img', { name: `${description.toUpperCase()} R$ 12,90` })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Imprimir placas' })
  ).toBeDisabled()
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Placas salvas.')).toBeVisible()

  const print = page.getByRole('link', { name: 'Imprimir placas' })
  await expect(print).toHaveAttribute('target', '_blank')
  const response = await page.request.get(
    (await print.getAttribute('href')) ?? ''
  )
  expect(response.headers()['content-type']).toBe('application/pdf')
  const pdf = await response.body()
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
})
