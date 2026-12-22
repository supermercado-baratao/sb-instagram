import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test('suggests the template colors from the chosen logo', async ({ page }) => {
  await page.goto('/configuracoes')
  // Navy on top and red below, on a transparent background
  const half = (color: string) =>
    sharp({
      create: { width: 200, height: 100, channels: 4, background: color }
    })
      .png()
      .toBuffer()
  const logo = await sharp({
    create: { width: 200, height: 200, channels: 4, background: '#00000000' }
  })
    .composite([
      { input: await half('#1c398e'), top: 0, left: 0 },
      { input: await half('#e7000b'), top: 100, left: 0 }
    ])
    .png()
    .toBuffer()
  await page
    .getByLabel('Enviar logo')
    .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: logo })

  await page
    .getByRole('button', { name: /^Usar cores do logo em / })
    .first()
    .click()

  await expect(
    page.getByRole('textbox', { name: 'Cor principal (código)' }).first()
  ).toHaveValue('#1c398e')
  await expect(
    page.getByRole('textbox', { name: 'Cor de destaque (código)' }).first()
  ).toHaveValue('#e7000b')
  await expect(page.getByText(/^Cores do logo aplicadas em /)).toBeVisible()
})

test('paints a part of the template apart from its two colors', async ({
  page
}) => {
  await page.goto('/configuracoes')
  await page
    .getByRole('button', { name: /^Cores de cada parte/ })
    .first()
    .click()

  const card = page
    .getByRole('textbox', { name: 'Fundo do cartão (código)' })
    .first()
  // The template's main color, which the text on the card takes too
  const primary = await page
    .getByRole('textbox', { name: 'Cor principal (código)' })
    .first()
    .inputValue()
  await card.fill(primary)
  await expect(
    page.getByText(/^Pouco contraste com fundo do cartão/)
  ).toBeVisible()
  await expect(
    page.getByText(/^Pouco contraste em texto no cartão/)
  ).toBeVisible()

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Configurações salvas.')).toBeVisible()

  await page.reload()
  const trigger = page
    .getByRole('button', { name: /^Cores de cada parte · 1 alterada/ })
    .first()
  await trigger.click()
  await expect(card).toHaveValue(primary)

  // Back to the default, so a reused server keeps the same templates on every run
  await page
    .getByRole('button', { name: 'Usar a cor padrão em Fundo do cartão' })
    .first()
    .click()
  await expect(
    page.getByLabel('Fundo do cartão', { exact: true }).first()
  ).toBeFocused()
  await expect(card).toHaveValue('#ffffff')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Configurações salvas.')).toBeVisible()
})
