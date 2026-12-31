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

test('fills, saves and downloads a notice in both formats', async ({
  page
}) => {
  // Each PNG is rendered by the poster renderer's Chromium on a cold `next dev` (#35)
  test.slow()
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Avisos' })
    .click()
  await expect(page).toHaveURL('/avisos')
  await expect(page).toHaveTitle('Avisos · SB Instagram')

  // The notice is saved, so a reused server opens the one a previous run left
  await page.getByRole('button', { name: 'Funcionamento' }).click()
  const title = `Funcionamento no Ano Novo ${Date.now()}`
  await page.getByLabel('Título').fill(title)
  await page.getByLabel('Mensagem final (opcional)').fill('Feliz 2027!')
  const days = page.getByRole('list').filter({
    has: page.getByRole('listitem', { name: 'Dia 1' })
  })
  while ((await days.getByRole('listitem').count()) > 2) {
    await page.getByRole('button', { name: 'Remover dia 3' }).click()
  }
  // The day a new instance opens with depends on today's date, and so does its name
  const second = days.getByRole('listitem', { name: 'Dia 2' })
  await second.getByLabel('Data').fill('2026-12-25')
  await second.getByLabel('Nome (opcional)').fill('Natal')
  await page.getByRole('button', { name: 'Adicionar dia' }).click()
  const third = days.getByRole('listitem', { name: 'Dia 3' })
  await expect(third.getByLabel('Data')).toHaveValue('2026-12-26')
  await third.getByLabel('Data').fill('2027-01-01')
  await third.getByLabel('Nome (opcional)').fill('Ano Novo')
  await third.getByRole('button', { name: 'Fechado' }).click()
  await expect(third.getByLabel('Das')).toHaveCount(0)

  const preview = page.getByRole('complementary', { name: 'Pré-visualização' })
  const art = preview.getByRole('article', { name: title })
  await expect(art.getByText('Ano Novo', { exact: true })).toBeVisible()
  await expect(art.getByText('Feliz 2027!')).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'Principal' })
  const leave = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })
  await nav.getByRole('link', { name: 'Locução' }).click()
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

  // Downloading doesn't save, so leaving still asks
  await nav.getByRole('link', { name: 'Locução' }).click()
  await leave.getByRole('button', { name: 'Continuar editando' }).click()

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Aviso salvo.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Título')).toHaveValue(title)
  await expect(
    page.getByRole('button', { name: 'Stories (9:16)' })
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(third.getByLabel('Nome (opcional)')).toHaveValue('Ano Novo')
  await expect(third.getByLabel('Das')).toHaveCount(0)

  await nav.getByRole('link', { name: 'Locução' }).click()
  await expect(page).toHaveURL('/comercial')
  await expect(leave).toBeHidden()
})

test('writes a greeting without losing the hours', async ({ page }) => {
  // The PNG is rendered by the poster renderer's Chromium on a cold `next dev` (#35)
  test.slow()
  await page.goto('/avisos')
  await page.getByRole('button', { name: 'Funcionamento' }).click()
  const hoursTitle = `Horários ${Date.now()}`
  await page.getByLabel('Título').fill(hoursTitle)

  await page.getByRole('button', { name: 'Mensagem', exact: true }).click()
  await page.getByRole('button', { name: 'Feed (4:5)' }).click()
  await expect(page.getByRole('listitem', { name: 'Dia 1' })).toHaveCount(0)
  const title = `Feliz Natal ${Date.now()}`
  await page.getByLabel('Título').fill(title)
  await page
    .getByRole('textbox', { name: 'Mensagem', exact: true })
    .fill('Mesa farta e casa cheia!')
  const art = page
    .getByRole('complementary', { name: 'Pré-visualização' })
    .getByRole('article', { name: title })
  await expect(art.getByText('Mesa farta e casa cheia!')).toBeVisible()
  const png = await downloadPng(page)
  expect(png.size).toEqual({ width: 1080, height: 1350 })

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Aviso salvo.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Título')).toHaveValue(title)
  await page.getByRole('button', { name: 'Funcionamento' }).click()
  await expect(page.getByLabel('Título')).toHaveValue(hoursTitle)
})

test('refuses an image of an invalid notice', async ({ request }) => {
  const response = await request.get('/avisos/imagem.png?dados=%7B')
  expect(response.status()).toBe(400)
})
