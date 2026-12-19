import { expect, type Page } from '@playwright/test'

// Every test shares the instance's single offer, so each one starts by emptying what it left
export const openEmptyOffer = async (page: Page) => {
  await page.goto('/')
  await expect(page.getByLabel('Válida até')).toBeVisible()
  await page.getByRole('button', { name: 'Mais ações' }).click()
  const clear = page.getByRole('menuitem', {
    name: 'Limpar produtos de todas as artes'
  })
  await expect(clear).toBeVisible()
  if ((await clear.getAttribute('aria-disabled')) === 'true') {
    await page.keyboard.press('Escape')
    // The closing menu gives the focus back, which would take it from the field used next
    await expect(clear).toBeHidden()
    await expect(page.getByRole('button', { name: 'Mais ações' })).toBeFocused()
    return
  }

  await clear.click()
  await page
    .getByRole('alertdialog', {
      name: 'Limpar os produtos de todas as artes?'
    })
    .getByRole('button', { name: 'Limpar produtos de todas as artes' })
    .click()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()
}

// What reaches the whole offer sits in one menu (#184)
export const chooseOfferAction = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Mais ações' }).click()
  await page.getByRole('menuitem', { name }).click()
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
