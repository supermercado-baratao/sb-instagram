import { expect, test } from '@playwright/test'

import { getTestCode } from './codes'

test('scans a product into the signs and prints them', async ({ page }) => {
  test.slow()
  const code = getTestCode(Date.now())
  const description = `Placa ${code}`

  await page.goto('/placas')
  const codeField = page.getByLabel('Bipe ou digite o código')
  const sizes = page.getByRole('group', { name: 'Tamanhos' })
  await sizes.getByRole('button', { name: /^Faixa de gôndola/ }).click()
  await codeField.fill(code)
  await codeField.press('Enter')
  await page.getByRole('button', { name: 'Cadastrar produto' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  await dialog.getByLabel('Descrição', { exact: true }).fill(description)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  const signs = page.getByRole('row', { name: description })
  await expect(signs).toHaveCount(2)
  const sign = signs.first()
  await expect(codeField).toBeFocused()
  const price = sign.getByLabel(`Preço de ${description} (R$)`)
  // Clicking without a price takes the store to it
  await page.getByRole('button', { name: 'Salvar e imprimir' }).click()
  await expect(price).toBeFocused()
  await price.fill('12,90')
  await expect(
    page
      .getByRole('img', { name: `${description.toUpperCase()} R$ 12,90` })
      .first()
  ).toBeVisible()
  await expect(signs.last().getByLabel(/^Preço de/)).toHaveValue('12,90')

  // Headless Chromium downloads a PDF, so the tab itself has nothing to check
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Salvar e imprimir' }).click()
  await popup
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
