import { expect, type Page } from '@playwright/test'

// Every test shares the instance's single offer, so each one starts by emptying what it left
export const openEmptyOffer = async (page: Page) => {
  await page.goto('/')
  const clear = page.getByRole('button', {
    name: 'Limpar produtos de todas as artes'
  })
  await expect(page.getByLabel('Válida até')).toBeVisible()
  if (await clear.isDisabled()) return

  await clear.click()
  await page
    .getByRole('alertdialog', {
      name: 'Limpar os produtos de todas as artes?'
    })
    .getByRole('button', { name: 'Limpar produtos de todas as artes' })
    .click()
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()
}

export const chooseGenerationAction = async (
  page: Page,
  number: number | string | undefined,
  action: string | RegExp
) => {
  await page.getByRole('button', { name: `Ações da oferta ${number}` }).click()
  await page
    .getByRole('menu', { name: `Ações da oferta ${number}` })
    .getByRole('menuitem', { name: action })
    .click()
}
