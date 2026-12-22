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

test('creates a sign size by its measures and offers it in the signs (#192)', async ({
  page
}) => {
  test.slow()
  const name = `Gôndola ${Date.now()}`

  await page.goto('/configuracoes/placas')
  await page.getByRole('button', { name: 'Adicionar tamanho' }).click()
  const card = page.getByRole('group', { name: 'Novo tamanho' })
  const nameField = card.getByLabel(/^Nome do tamanho/)
  await expect(nameField).toBeFocused()
  await nameField.fill(name)
  const size = page.getByRole('group', { name })
  await size.getByLabel('Largura (mm)').fill('200')
  await size.getByLabel('Altura (mm)').fill('40')
  await expect(
    size.getByText('Placa de 200 x 40 mm, 5 por folha')
  ).toBeVisible()
  // A sign much wider than tall puts the price beside the text
  await expect(size.getByRole('button', { name: 'Faixa' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Placas salvas.')).toBeVisible()

  await page.goto('/placas')
  await expect(
    page.getByRole('group', { name: 'Tamanhos' }).getByRole('button', { name })
  ).toBeVisible()

  // Leaves the instance's sizes as they were, since a reused server keeps them
  await page.goto('/configuracoes/placas')
  await page.getByRole('button', { name: `Excluir ${name}` }).click()
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Placas salvas.')).toBeVisible()
})
