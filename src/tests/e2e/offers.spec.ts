import { readFile } from 'node:fs/promises'

import { expect, test } from '@playwright/test'
import { unzipSync } from 'fflate'

import { POSTER_SIZE } from '@/constants/poster'
import { getPosterFormatSize } from '@/models/poster/poster'

import { getTestCode } from './codes'
import {
  chooseGenerationAction,
  chooseOfferAction,
  openEmptyOffer
} from './offer-helpers'

// The IHDR chunk holds the width and height right after the 8-byte signature and its header
const getPngSize = (data: Uint8Array) => {
  const png = Buffer.from(data)
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
}

test('fills an offer page, saves it, generates it and keeps the generation when a product changes', async ({
  page
}) => {
  // On a cold `next dev` this test compiles most routes and launches the poster renderer's
  // Chromium, which outlasts the default timeout on a loaded machine (#35)
  test.slow()

  // A reused e2e server keeps its data between runs, so each run uses a code it never saw
  const code = getTestCode(Date.now())
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill('Feijão carioca')
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText('Feijão carioca salvo')).toBeVisible()

  await openEmptyOffer(page)

  await page.getByLabel('Produto 1', { exact: true }).fill(code)
  await page.getByLabel('Produto 1', { exact: true }).press('Enter')
  const price = page.getByLabel('Preço de Feijão carioca (R$)')
  await expect(price).toBeFocused()
  // Only now: a product placed proves the page is hydrated, or the filled date would be lost
  await page.getByLabel('Válida até').fill('2099-11-12')

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Falta o preço')).toBeVisible()

  await price.fill('7,89')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()

  await page.reload()
  await expect(price).toHaveValue('7,89')
  await expect(page.getByLabel('Válida até')).toHaveValue('2099-11-12')

  await page.getByRole('button', { name: 'Gerar oferta' }).click()
  await expect(page.getByText(/Oferta \d+ gerada\./)).toBeVisible()
  // Edits made after generating must still ask before the toast's link leaves the page
  await page.getByLabel('Título do destaque').fill('Editado depois de gerar')
  const viewGenerations = page.getByRole('link', {
    name: 'Ver ofertas geradas'
  })
  const leaveDialog = page.getByRole('alertdialog', {
    name: 'Sair sem salvar?'
  })
  const keepEditing = leaveDialog.getByRole('button', {
    name: 'Continuar editando'
  })
  await viewGenerations.click()
  await expect(keepEditing).toBeFocused()
  // Staying on the page keeps the toast, which may hold a warning that stays until closed
  await keepEditing.click()
  await expect(leaveDialog).toBeHidden()
  await expect(viewGenerations).toBeVisible()
  await expect(page.getByLabel('Título do destaque')).toBeFocused()
  await viewGenerations.click()
  await leaveDialog.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(page).toHaveURL('/historico')
  await expect(viewGenerations).toBeHidden()
  // A reused e2e server keeps the generations of a previous run, so the newest one is picked
  const generation = page
    .getByRole('listitem')
    .filter({
      has: page.getByRole('heading', {
        name: /Oferta \d+ · válida até 12\/11\/2099/
      })
    })
    .first()
  const heading = await generation.getByRole('heading').textContent()
  const number = /\d+/.exec(heading ?? '')?.[0]
  await expect(
    generation.getByRole('img', {
      name: new RegExp(`Arte 1 da oferta ${number}`)
    })
  ).toBeVisible()

  // The generation keeps what was generated, so a product changed later never reaches it
  await page.goto('/')
  await page.getByRole('button', { name: 'Editar Feijão carioca' }).click()
  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  await editDialog.getByLabel('Descrição', { exact: true }).fill('Feijão preto')
  await editDialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText('Feijão preto atualizado.')).toBeVisible()

  await page.goto('/historico')
  const downloadEvent = page.waitForEvent('download')
  await chooseGenerationAction(page, number, 'Baixar artes (feed)')
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe(`oferta-${number}-artes.zip`)
  const zip = unzipSync(await readFile(await download.path()))

  expect(Object.keys(zip)).toEqual(['pagina-1.png'])
  expect(getPngSize(zip['pagina-1.png'])).toEqual(POSTER_SIZE)

  const storiesEvent = page.waitForEvent('download')
  await chooseGenerationAction(page, number, 'Baixar artes (Stories)')
  const storiesDownload = await storiesEvent
  expect(storiesDownload.suggestedFilename()).toBe(
    `oferta-${number}-artes-stories.zip`
  )
  const storiesZip = unzipSync(await readFile(await storiesDownload.path()))

  expect(Object.keys(storiesZip)).toEqual(['pagina-1-stories.png'])
  expect(getPngSize(storiesZip['pagina-1-stories.png'])).toEqual(
    getPosterFormatSize('story')
  )

  // Headless Chromium downloads a PDF instead of showing it, so the popup never settles on its URL
  const pdfEvent = page
    .context()
    .waitForEvent('request', (request) =>
      request.url().endsWith('/paginas.pdf')
    )
  await chooseGenerationAction(page, number, /Imprimir artes/)
  const pdfRequest = await pdfEvent
  // A downloaded response has no body to read, so the PDF is fetched again
  const response = await page.request.get(pdfRequest.url())
  expect(response.headers()['content-type']).toBe('application/pdf')
  const body = await response.body()
  const pdf = body.toString('latin1')
  // One sheet per offer page; `/Type /Pages` is the page tree, not a sheet
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1)

  // The PDF popup may still deliver its own download, so the JSON one is picked by name
  const jsonEvent = page.waitForEvent('download', (download) =>
    download.suggestedFilename().endsWith('.json')
  )
  await chooseGenerationAction(page, number, 'Baixar dados (JSON)')
  const jsonDownload = await jsonEvent
  const json = JSON.parse(await readFile(await jsonDownload.path(), 'utf8'))
  expect(json.pages).toEqual([
    {
      number: 1,
      products: [
        {
          description: 'Feijão carioca',
          unit: null,
          codes: [code],
          price: '7,89'
        }
      ]
    }
  ])

  await chooseGenerationAction(page, number, 'Roteiro da locução…')
  const scriptDialog = page.getByRole('dialog', {
    name: `Roteiro da locução da oferta ${number}`
  })
  // A reused e2e server keeps the opening and closings of a previous run, so only the product line
  // is fixed
  const script = scriptDialog.getByRole('list', { name: 'Roteiro da locução' })
  await expect(script).toContainText(
    /- feijão carioca(, .+)?: sete e oitenta e nove/
  )

  // The store fixes a block before recording it, and can bring the generated text back (#188)
  await scriptDialog
    .getByRole('button', { name: 'Editar texto: Arte 1' })
    .click()
  const text = scriptDialog.getByLabel('Texto: Arte 1')
  await expect(text).toBeFocused()
  await text.fill('[animado] Feijão carioca só hoje!')
  await scriptDialog.press('Escape')
  const leave = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })
  await leave.getByRole('button', { name: 'Continuar editando' }).click()
  await scriptDialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Texto salvo: Arte 1.')).toBeVisible()
  await expect(script).toContainText('[animado] Feijão carioca só hoje!')
  await expect(scriptDialog.getByText('Texto editado')).toBeVisible()
  await expect(
    scriptDialog.getByRole('button', { name: 'Editar texto: Arte 1' })
  ).toBeFocused()

  await scriptDialog
    .getByRole('button', { name: 'Restaurar original: Arte 1' })
    .click()
  await page
    .getByRole('alertdialog', { name: 'Restaurar o texto original?' })
    .getByRole('button', { name: 'Restaurar original' })
    .click()
  await expect(
    page.getByText('Texto original restaurado: Arte 1.')
  ).toBeVisible()
  await expect(script).not.toContainText('só hoje')
  await expect(scriptDialog.getByText('Texto editado')).toBeHidden()
  await scriptDialog.press('Escape')
  await expect(
    page.getByRole('button', { name: `Ações da oferta ${number}` })
  ).toBeFocused()

  await chooseGenerationAction(page, number, 'Excluir…')
  await page
    .getByRole('alertdialog', { name: `Excluir a oferta ${number}?` })
    .getByRole('button', { name: 'Excluir' })
    .click()
  await expect(page.getByText(`Oferta ${number} excluída.`)).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Ofertas geradas', level: 1 })
  ).toBeFocused()
})

test('registers a missing product from an offer slot', async ({ page }) => {
  const code = getTestCode(Date.now())
  const slotCode = page.getByLabel('Produto 1', { exact: true })

  await openEmptyOffer(page)

  await slotCode.fill(code)
  await slotCode.press('Enter')
  await expect(page.getByText(`Código ${code} não cadastrado.`)).toBeVisible()
  await page
    .getByRole('button', { name: 'Cadastrar produto (Produto 1)', exact: true })
    .click()

  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  await expect(
    dialog.getByLabel('Código de barras ou código interno')
  ).toHaveValue(code)
  await expect(dialog.getByLabel('Descrição', { exact: true })).toBeFocused()
  await dialog.getByLabel('Descrição', { exact: true }).fill('Arroz agulhinha')
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByLabel('Preço de Arroz agulhinha (R$)')).toBeFocused()
})

test('places a product searched by name in an offer slot', async ({ page }) => {
  const stamp = Date.now()
  const code = getTestCode(stamp)
  const name = `Sabão em pó ${stamp}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await openEmptyOffer(page)

  const slotCode = page.getByLabel('Produto 1', { exact: true })
  await slotCode.fill(`SABAO EM PO ${stamp}`)
  await expect(
    page.getByRole('option', { name: new RegExp(name) })
  ).toBeVisible()
  await slotCode.press('ArrowDown')
  await slotCode.press('Enter')

  await expect(page.getByLabel(`Preço de ${name} (R$)`)).toBeFocused()

  // With suggestions open but none highlighted, Enter still looks up the exact code, like a scan
  await page.getByRole('button', { name: `Tirar ${name} da arte` }).click()
  await slotCode.fill(code)
  await expect(
    page.getByRole('option', { name: new RegExp(name) })
  ).toBeVisible()
  await slotCode.press('Enter')
  await expect(page.getByLabel(`Preço de ${name} (R$)`)).toBeFocused()

  // The same product doesn't go in twice on a page
  const secondSlot = page.getByLabel('Produto 2', { exact: true })
  await secondSlot.fill(code)
  await secondSlot.press('Enter')
  await expect(page.getByText(`${name} já está nesta arte.`)).toBeVisible()
  await expect(page.getByLabel(`Preço de ${name} (R$)`)).toHaveCount(1)
})

test('moves products between the pages of the offer', async ({ page }) => {
  test.slow()
  const stamp = Date.now()
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')
  const names = ['Arroz', 'Feijão', 'Macarrão', 'Açúcar'].map(
    (name) => `${name} ${stamp}`
  )
  const [rice, beans, pasta] = names

  await page.goto('/produtos')
  for (const [index, name] of names.entries()) {
    await page.getByRole('button', { name: 'Cadastrar produto' }).click()
    await productCode.fill(getTestCode(stamp, index))
    await productCode.press('Enter')
    await dialog.getByLabel('Descrição', { exact: true }).fill(name)
    await dialog.getByRole('button', { name: 'Salvar produto' }).click()
    await expect(page.getByText(`${name} salvo`)).toBeVisible()
  }

  const place = async (position: number, index: number, price: string) => {
    const slot = page.getByLabel(`Produto ${position}`, { exact: true })
    await slot.fill(getTestCode(stamp, index))
    await slot.press('Enter')
    await page.getByLabel(`Preço de ${names[index]} (R$)`).fill(price)
  }
  const openMoveMenu = (name: string) =>
    page
      .getByRole('button', {
        name: `Mover ou copiar ${name}`
      })
      .click()
  const moveTo = (name: string) =>
    page.getByRole('menuitem', { name: `Mover para ${name}` }).click()

  await openEmptyOffer(page)
  await place(1, 0, '10,00')
  await place(2, 1, '20,00')

  await page.getByRole('button', { name: 'Adicionar arte' }).click()
  const layout = page.getByRole('group', { name: 'Produtos na arte' })
  await layout.getByRole('button', { name: '3' }).click()
  await place(1, 2, '30,00')
  await place(2, 3, '40,00')

  await page.getByRole('tab', { name: 'Arte 1' }).click()

  // Goes with its price to the first empty slot of the page, and the editor stays on this page
  await openMoveMenu(rice)
  await moveTo('Arte 2')
  await expect(page.getByRole('tab', { name: 'Arte 1' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await expect(page.getByText(`${rice} movido para a arte 2.`)).toBeVisible()
  await expect(page.getByLabel('Produto 1', { exact: true })).toBeFocused()

  // The full page asks: first a trade, which keeps both prices
  await openMoveMenu(beans)
  await moveTo('Arte 2 (cheia)')
  const full = page.getByRole('dialog', { name: 'A arte 2 está cheia' })
  // The menu returns the focus when it unmounts, after its exit animation, so this waits for that
  await expect(page.locator('[data-slot="dropdown-menu-content"]')).toHaveCount(
    0
  )
  await expect(full.locator(':focus')).toHaveCount(1)
  await full.getByRole('button', { name: new RegExp(pasta) }).click()
  await expect(page.getByLabel(`Preço de ${pasta} (R$)`)).toHaveValue('30,00')
  await expect(
    page.getByRole('button', {
      name: `Mover ou copiar ${pasta}`
    })
  ).toBeFocused()

  // Then a new page, past the last one
  await openMoveMenu(pasta)
  await moveTo('Arte 2 (cheia)')
  await full.getByRole('button', { name: 'Criar arte nova' }).click()
  await expect(page.getByRole('tab', { name: 'Arte 3' })).toBeVisible()
  await expect(page.getByLabel('Produto 2', { exact: true })).toBeFocused()

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()

  await page.reload()
  await page.getByRole('tab', { name: 'Arte 2' }).click()
  await expect(page.getByLabel(`Preço de ${rice} (R$)`)).toHaveValue('10,00')
  await expect(page.getByLabel(`Preço de ${beans} (R$)`)).toHaveValue('20,00')
  await page.getByRole('tab', { name: 'Arte 3' }).click()
  await expect(page.getByLabel(`Preço de ${pasta} (R$)`)).toHaveValue('30,00')
})

test('keeps one price for a product placed on two pages', async ({ page }) => {
  test.slow()
  const code = getTestCode(Date.now())
  const name = `Café ${code}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')
  const price = page.getByLabel(`Preço de ${name} (R$)`)

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await openEmptyOffer(page)
  const slot = page.getByLabel('Produto 1', { exact: true })
  await slot.fill(code)
  await slot.press('Enter')
  await price.fill('15,90')

  // The scan brings the price, selected, so typing replaces it on both pages
  await page.getByRole('button', { name: 'Adicionar arte' }).click()
  await slot.fill(code)
  await slot.press('Enter')
  await expect(price).toHaveValue('15,90')
  await expect(price).toBeFocused()
  await expect(page.getByText('Produto repetido na arte 1.')).toBeVisible()
  // Pages left by other tests stay, so the new page isn't always the second
  const newPage = await page.getByRole('tab', { name: /^Arte \d+$/ }).count()
  await page.keyboard.type('13,50')

  await page.getByRole('tab', { name: 'Arte 1' }).click()
  await expect(price).toHaveValue('13,50')
  await expect(
    page.getByText(`Produto repetido na arte ${newPage}.`)
  ).toBeVisible()
})

test('copies a product to another page of the offer', async ({ page }) => {
  test.slow()
  const code = getTestCode(Date.now())
  const name = `Óleo ${code}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')
  const price = page.getByLabel(`Preço de ${name} (R$)`)
  const menuButton = page.getByRole('button', {
    name: `Mover ou copiar ${name}`
  })

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await openEmptyOffer(page)
  const slot = page.getByLabel('Produto 1', { exact: true })
  await slot.fill(code)
  await slot.press('Enter')
  await price.fill('8,99')
  // Pages left by other tests stay, so the new page isn't always the second
  const newPage =
    (await page.getByRole('tab', { name: /^Arte \d+$/ }).count()) + 1

  // The product stays in its slot, and the editor stays on this page
  await menuButton.click()
  await page.getByRole('menuitem', { name: 'Copiar para Arte nova' }).click()
  await expect(
    page.getByText(`${name} copiado para a nova arte ${newPage}.`)
  ).toBeVisible()
  await expect(price).toHaveValue('8,99')
  await expect(menuButton).toBeFocused()

  // A page that has the product can't take another copy
  await menuButton.click()
  await expect(
    page.getByRole('menuitem', {
      name: `Copiar para Arte ${newPage} (já tem este produto)`
    })
  ).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')

  await page.getByRole('tab', { name: `Arte ${newPage}` }).click()
  await expect(price).toHaveValue('8,99')
  await expect(page.getByText('Produto repetido na arte 1.')).toBeVisible()
})

test('edits a product placed in an offer slot', async ({ page }) => {
  const code = getTestCode(Date.now())
  const createDialog = page.getByRole('dialog', {
    name: 'Cadastrar produto'
  })
  const productCode = createDialog.getByLabel(
    'Código de barras ou código interno'
  )

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await createDialog
    .getByLabel('Descrição', { exact: true })
    .fill('Café torrado')
  await createDialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText('Café torrado salvo')).toBeVisible()

  await openEmptyOffer(page)

  await page.getByLabel('Produto 1', { exact: true }).fill(code)
  await page.getByLabel('Produto 1', { exact: true }).press('Enter')
  await page.getByLabel('Preço de Café torrado (R$)').fill('15,90')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()

  await page.getByRole('button', { name: 'Editar Café torrado' }).click()
  const dialog = page.getByRole('dialog', { name: 'Editar produto' })
  await expect(dialog.getByLabel('Descrição', { exact: true })).toBeFocused()
  await dialog.getByLabel('Descrição', { exact: true }).fill('Café extraforte')
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByText('Café extraforte atualizado.')).toBeVisible()
  await expect(page.getByLabel('Preço de Café extraforte (R$)')).toHaveValue(
    '15,90'
  )
  await expect(page.getByText('Tudo salvo')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Editar Café extraforte' })
  ).toBeFocused()
})

test('clears the prices or the products of the offer or of one page', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const productName = 'Óleo de soja'
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(productName)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${productName} salvo`)).toBeVisible()

  await openEmptyOffer(page)
  await page.getByLabel('Produto 1', { exact: true }).fill(code)
  await page.getByLabel('Produto 1', { exact: true }).press('Enter')
  const price = page.getByLabel(`Preço de ${productName} (R$)`)
  await price.fill('8,49')
  await page.getByLabel('Válida até').fill('2099-11-12')

  await chooseOfferAction(page, 'Limpar preços de todas as artes')
  const pricesDialog = page.getByRole('alertdialog', {
    name: 'Limpar os preços de todas as artes?'
  })
  await expect(pricesDialog).toContainText('O produto continua na arte')
  await pricesDialog
    .getByRole('button', { name: 'Limpar preços de todas as artes' })
    .click()
  await expect(price).toHaveValue('')
  await expect(price).toBeFocused()
  await expect(page.getByLabel('Válida até')).toHaveValue('')

  await chooseOfferAction(page, 'Limpar produtos de todas as artes')
  const productsDialog = page.getByRole('alertdialog', {
    name: 'Limpar os produtos de todas as artes?'
  })
  await expect(productsDialog).toContainText('O produto sai da arte')
  await productsDialog
    .getByRole('button', { name: 'Limpar produtos de todas as artes' })
    .click()
  await expect(price).toBeHidden()
  await expect(page.getByLabel('Produto 1', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Produto 1', { exact: true })).toBeFocused()

  await page.getByLabel('Produto 1', { exact: true }).fill(code)
  await page.getByLabel('Produto 1', { exact: true }).press('Enter')
  await page.getByLabel('Válida até').fill('2099-11-12')
  await page.getByRole('button', { name: 'Limpar produtos da arte' }).click()
  const pageDialog = page.getByRole('alertdialog', {
    name: 'Limpar os produtos da arte 1?'
  })
  await expect(pageDialog).toContainText('O produto desta arte sai')
  await pageDialog
    .getByRole('button', { name: 'Limpar produtos da arte' })
    .click()
  await expect(price).toBeHidden()
  await expect(page.getByLabel('Produto 1', { exact: true })).toBeFocused()
  await expect(page.getByLabel('Válida até')).toHaveValue('2099-11-12')
})

test('restores the offer saved before a mistaken save, and restoring again undoes it', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const productName = `Arroz restaurado ${code}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await productCode.fill(code)
  await productCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(productName)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${productName} salvo`)).toBeVisible()

  await openEmptyOffer(page)
  await page.getByLabel('Produto 1', { exact: true }).fill(code)
  await page.getByLabel('Produto 1', { exact: true }).press('Enter')
  const price = page.getByLabel(`Preço de ${productName} (R$)`)
  await price.fill('5,99')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()

  await openEmptyOffer(page)
  await expect(price).toBeHidden()

  await chooseOfferAction(page, 'Voltar à versão anterior')
  const restoreDialog = page.getByRole('alertdialog', {
    name: 'Voltar à versão anterior?'
  })
  await expect(restoreDialog).toContainText(' e 1 produto, com os preços')
  await restoreDialog
    .getByRole('button', { name: 'Voltar à versão anterior' })
    .click()
  await expect(page.getByText('Versão anterior restaurada.')).toBeVisible()
  await expect(price).toHaveValue('5,99')
  await expect(page.getByText('Tudo salvo')).toBeVisible()

  await page.reload()
  await expect(price).toHaveValue('5,99')

  await chooseOfferAction(page, 'Voltar à versão anterior')
  await expect(restoreDialog).toContainText(' e 0 produtos, com os preços')
  await restoreDialog
    .getByRole('button', { name: 'Voltar à versão anterior' })
    .click()
  await expect(price).toBeHidden()
  await expect(page.getByLabel('Produto 1', { exact: true })).toHaveValue('')
})

test('asks before leaving the offer editor with unsaved changes', async ({
  page
}) => {
  await openEmptyOffer(page)

  const highlight = page.getByLabel('Título do destaque')
  await highlight.fill('Oferta não salva')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Produtos' })
    .click()

  const dialog = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL('/')
  await expect(highlight).toHaveValue('Oferta não salva')

  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Produtos' })
    .click()
  await dialog.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(page).toHaveURL('/produtos')
})

test('keeps the products outside the page layout on screen and brings them back', async ({
  page
}) => {
  const stamp = Date.now()
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const productCode = dialog.getByLabel('Código de barras ou código interno')
  const names = ['Óleo', 'Farinha'].map((name) => `${name} ${stamp}`)
  const [oil, flour] = names

  await page.goto('/produtos')
  for (const [index, name] of names.entries()) {
    await page.getByRole('button', { name: 'Cadastrar produto' }).click()
    await productCode.fill(getTestCode(stamp, index))
    await productCode.press('Enter')
    await dialog.getByLabel('Descrição', { exact: true }).fill(name)
    await dialog.getByRole('button', { name: 'Salvar produto' }).click()
    await expect(page.getByText(`${name} salvo`)).toBeVisible()
  }

  await openEmptyOffer(page)
  const outside = page.getByRole('region', { name: 'Fora da arte' })
  const layout = page.getByRole('group', { name: 'Produtos na arte' })
  // An empty page shows only its layout, with no empty slots past it
  await expect(outside).toHaveCount(0)
  for (const [index, position] of [1, 5].entries()) {
    const slot = page.getByLabel(`Produto ${position}`, { exact: true })
    await slot.fill(getTestCode(stamp, index))
    await slot.press('Enter')
    await page.getByLabel(`Preço de ${names[index]} (R$)`).fill('9,90')
  }

  await layout.getByRole('button', { name: '4' }).click()
  await expect(outside.getByRole('group', { name: 'Produto 5' })).toContainText(
    flour
  )
  await expect(outside.getByRole('listitem')).toHaveCount(1)
  await expect(outside.getByText(oil)).toHaveCount(0)

  // Crosses the poster's edge like any other slot, and the focus stays on the control
  const moveMenu = page.getByRole('button', {
    name: `Mover ou copiar ${flour}`
  })
  await moveMenu.click()
  await page.getByRole('menuitem', { name: 'Mover para Antes' }).click()
  await expect(outside.getByText(flour)).toHaveCount(0)
  const lastSlot = page.getByRole('group', { name: 'Produto 4', exact: true })
  await expect(lastSlot).toContainText(flour)
  await expect(moveMenu).toBeFocused()

  const handle = page.getByRole('button', { name: `Arrastar ${flour}` })
  await handle.press('ArrowRight')
  await expect(outside.getByRole('group', { name: 'Produto 5' })).toContainText(
    flour
  )
  await expect(handle).toBeFocused()
  await handle.press('ArrowLeft')
  await expect(lastSlot).toContainText(flour)
  await expect(page.getByText(`${flour}: posição 4 de 4.`)).toBeAttached()

  // Dragging swaps the two slots
  const firstSlot = page.getByRole('group', { name: 'Produto 1', exact: true })
  await handle.scrollIntoViewIfNeeded()
  const from = await handle.boundingBox()
  const to = await firstSlot.boundingBox()
  if (!from || !to) throw new Error('The slots are not on screen')
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 10
  })
  await page.mouse.up()
  await expect(firstSlot).toContainText(flour)
  await expect(lastSlot).toContainText(oil)
  await expect(handle).toBeFocused()

  const oilHandle = page.getByRole('button', { name: `Arrastar ${oil}` })
  await oilHandle.press('ArrowRight')
  await expect(outside.getByRole('group', { name: 'Produto 5' })).toContainText(
    oil
  )

  // The emptied slot leaves the screen, so the focus goes back to the poster's last slot
  await page.getByRole('button', { name: `Tirar ${oil} da arte` }).click()
  await expect(outside).toHaveCount(0)
  await expect(page.getByLabel('Produto 4', { exact: true })).toBeFocused()

  await layout.getByRole('button', { name: '6' }).click()
  await layout.getByRole('button', { name: '4' }).click()
  await expect(outside).toHaveCount(0)
})

test('switches the offer to the Black Friday theme and back, keeping each page template', async ({
  page
}) => {
  await openEmptyOffer(page)
  const theme = page.getByRole('combobox', { name: 'Tema' })
  const template = page.getByRole('combobox', { name: 'Modelo' })
  const templateName = await template.textContent()

  await theme.click()
  await page.getByRole('option', { name: 'Black Friday' }).click()
  await expect(template).toHaveAccessibleDescription(
    'O tema Black Friday usa cores próprias. O modelo volta ao escolher Cores da loja.'
  )
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()

  await page.reload()
  await expect(theme).toContainText('Black Friday')
  await expect(template).toHaveText(templateName ?? '')

  await theme.click()
  await page.getByRole('option', { name: 'Cores da loja' }).click()
  await expect(template).not.toHaveAccessibleDescription(/Black Friday/)
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()
})

test('refuses a save made from an offer another tab saved meanwhile, keeping the screen (#169)', async ({
  page,
  context
}) => {
  await openEmptyOffer(page)
  const other = await context.newPage()
  await other.goto('/')
  // A fill before hydration never reaches the editor's state
  await expect(async () => {
    await other.getByLabel('Válida até').fill('')
    await other.getByLabel('Válida até').fill('2027-01-15')
    await expect(other.getByText('Alterações não salvas')).toBeVisible({
      timeout: 1000
    })
  }).toPass()
  await other.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(other.getByText('Oferta salva.')).toBeVisible()
  await other.close()

  const validity = page.getByLabel('Válida até')
  await validity.fill('2027-02-20')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  const conflict = page.getByRole('alertdialog', {
    name: 'Esta página está desatualizada'
  })
  await expect(conflict).toContainText('antes do último salvamento da oferta')

  await conflict.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(conflict).toBeHidden()
  await expect(validity).toHaveValue('2027-02-20')
  await expect(page.getByText('Alterações não salvas')).toBeVisible()

  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await conflict.getByRole('button', { name: 'Recarregar a página' }).click()
  await expect(validity).toHaveValue('2027-01-15')
  await expect(page.getByText('Tudo salvo')).toBeVisible()

  await validity.fill('2027-02-20')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Oferta salva.')).toBeVisible()
})

test('saves and generates at once, asking first when the validity has passed', async ({
  page
}) => {
  test.slow()
  await openEmptyOffer(page)
  const validUntil = page.getByLabel('Válida até')
  await validUntil.fill('2020-01-31')
  await expect(page.getByText('Esta data já passou.')).toBeVisible()

  const generate = page.getByRole('button', { name: 'Salvar e gerar' })
  await generate.click()
  const dialog = page.getByRole('alertdialog', { name: 'A validade já passou' })
  await expect(dialog).toContainText('válida até 31/01/2020')
  await dialog.getByRole('button', { name: 'Corrigir a validade' }).click()
  await expect(validUntil).toBeFocused()
  await expect(page.getByText('Alterações não salvas')).toBeVisible()

  await validUntil.fill('2099-12-31')
  await expect(page.getByText('Esta data já passou.')).toBeHidden()
  await generate.click()
  await expect(page.getByText(/^Oferta \d+ gerada\.$/)).toBeVisible({
    timeout: 60_000
  })
  await expect(page.getByText('Tudo salvo')).toBeVisible()
})
