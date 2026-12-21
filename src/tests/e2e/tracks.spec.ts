import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { expect, test } from '@playwright/test'

const run = promisify(execFile)

test('uploads a background track, sets where the voice comes in and deletes it', async ({
  page
}, testInfo) => {
  // A tone, so the test needs no audio fixture in git; the name is unique to the run, since a
  // reused server keeps its data
  const name = `Faixa ${Date.now()}`
  const file = testInfo.outputPath(`${name}.mp3`)
  await run('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:duration=45',
    file
  ])

  await page.goto('/configuracoes/locucao')
  await page.locator('input[type="file"]').setInputFiles(file)
  await expect(page.getByText(`Trilha ${name} enviada.`)).toBeVisible()
  const row = page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ hasText: name })
  await expect(row).toContainText('0:45 · a voz entra em 9 s')

  await row.getByRole('button', { name: `Editar a trilha ${name}` }).click()
  const dialog = page.getByRole('dialog', { name: `Editar a trilha ${name}` })
  const intro = dialog.getByLabel('Início da voz, em segundos')
  await intro.fill('20')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByText('Use até 15 segundos')).toBeVisible()
  await expect(intro).toBeFocused()
  await intro.fill('8,5')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText(`Trilha ${name} salva.`)).toBeVisible()
  await expect(row).toContainText('a voz entra em 8,5 s')

  await row.getByRole('button', { name: `Excluir a trilha ${name}` }).click()
  await page
    .getByRole('alertdialog', { name: `Excluir a trilha ${name}?` })
    .getByRole('button', { name: 'Excluir' })
    .click()
  await expect(page.getByText(`Trilha ${name} excluída.`)).toBeVisible()
  await expect(row).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Enviar trilha' })
  ).toBeFocused()
})
