import { readFile } from 'node:fs/promises'

import { expect, type Page, test } from '@playwright/test'

const downloadPng = async (page: Page) => {
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar imagem' }).click()
  const download = await downloadEvent
  const png = await readFile(await download.path())
  return {
    name: download.suggestedFilename(),
    // The IHDR chunk holds the width and height right after the 8-byte signature and its header
    size: { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
  }
}

test('fills a notice and downloads it in both formats', async ({ page }) => {
  // Each PNG is rendered by the poster renderer's Chromium on a cold `next dev` (#35)
  test.slow()
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Avisos' })
    .click()
  await expect(page).toHaveURL('/avisos')
  await expect(page).toHaveTitle('Avisos · SB Instagram')

  await page.getByLabel('Título').fill('Funcionamento no Ano Novo')
  await page.getByLabel('Mensagem final (opcional)').fill('Feliz 2027!')
  const days = page.getByRole('list').filter({
    has: page.getByRole('listitem', { name: 'Dia 1' })
  })
  await page.getByRole('button', { name: 'Adicionar dia' }).click()
  const third = days.getByRole('listitem', { name: 'Dia 3' })
  await expect(third.getByLabel('Data')).toHaveValue(/^\d{4}-12-26$/)
  await third.getByLabel('Data').fill('2027-01-01')
  await third.getByLabel('Nome (opcional)').fill('Ano Novo')
  await third.getByRole('button', { name: 'Fechado' }).click()
  await expect(third.getByLabel('Das')).toHaveCount(0)

  const preview = page.getByRole('complementary', { name: 'Pré-visualização' })
  const art = preview.getByRole('article', {
    name: 'Funcionamento no Ano Novo'
  })
  await expect(art.getByText('Ano Novo', { exact: true })).toBeVisible()
  await expect(art.getByText('Feliz 2027!')).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'Principal' })
  const leave = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })
  await nav.getByRole('link', { name: 'Comercial' }).click()
  await expect(leave).toBeVisible()
  await leave.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(page).toHaveURL('/avisos')

  expect(await downloadPng(page)).toEqual({
    name: 'aviso-feed.png',
    size: { width: 1080, height: 1350 }
  })

  await page.getByRole('button', { name: 'Stories (9:16)' }).click()
  expect(await downloadPng(page)).toEqual({
    name: 'aviso-stories.png',
    size: { width: 1080, height: 1920 }
  })

  // What was downloaded is what the store keeps, so leaving now asks nothing
  await nav.getByRole('link', { name: 'Comercial' }).click()
  await expect(page).toHaveURL('/comercial')
  await expect(leave).toBeHidden()
})

test('refuses an image of an invalid notice', async ({ request }) => {
  const response = await request.get('/avisos/imagem.png?dados=%7B')
  expect(response.status()).toBe(400)
})
