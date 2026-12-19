import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import { expect, type Page, test } from '@playwright/test'

import { getTestCode } from './codes'
import { openEmptyOffer } from './offer-helpers'

const API_KEY = 'e2e-key'

// Matched by id, as vr-api answers an internal code: no barcode and nulls where VR has no value
const getMatch = (code: string, priceInCents: number) => ({
  matchedBy: 'id',
  matchedCode: null,
  product: {
    id: 1,
    description: code,
    shortDescription: null,
    unit: null,
    codes: [],
    store: {
      active: true,
      priceInCents,
      nextDayPriceInCents: null,
      costInCents: 100
    }
  }
})

type OfferCheckRequest = {
  items: { codes: string[]; priceInCents: number }[]
}

const checkOfferItem = (
  prices: Map<string, number>,
  { codes, priceInCents }: OfferCheckRequest['items'][number]
) => {
  const results = codes.map((code) => {
    const price = prices.get(code)
    let status = 'not_found'
    if (price !== undefined) {
      status = price === priceInCents ? 'ok' : 'price_mismatch'
    }
    return {
      code,
      status,
      checkDigitValid: true,
      match: price === undefined ? null : getMatch(code, price),
      suggestions: []
    }
  })
  return { codes, priceInCents, status: results[0].status, results }
}

const readBody = async (request: IncomingMessage) => {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk as Buffer)
  return JSON.parse(Buffer.concat(chunks).toString()) as OfferCheckRequest
}

// Stands in for the store's management system (#154, #155), answering only the prices of `prices`
const startStoreSystem = async (prices: Map<string, number>) => {
  const server = createServer(async (request, response) => {
    if (request.headers.authorization !== `Bearer ${API_KEY}`) {
      response.writeHead(401).end()
      return
    }
    if (request.url === '/health') {
      response.writeHead(200).end()
      return
    }
    if (request.method === 'POST' && request.url === '/offers/validate') {
      const { items } = await readBody(request)
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({
          items: items.map((item) => checkOfferItem(prices, item))
        })
      )
      return
    }
    const code = decodeURIComponent(
      /^\/products\/codes\/(.+)$/.exec(request.url ?? '')?.[1] ?? ''
    )
    const price = prices.get(code)
    if (price === undefined) {
      response.writeHead(404).end()
      return
    }
    response
      .writeHead(200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify(getMatch(code, price)))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return { server, url: `http://127.0.0.1:${port}` }
}

const registerProduct = async (
  page: Page,
  code: string,
  description: string
) => {
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const codeField = dialog.getByLabel('Código de barras ou código interno')
  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await codeField.fill(code)
  await codeField.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(description)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${description} salvo`)).toBeVisible()
}

const saveStoreSystem = async (page: Page, url: string, apiKey = '') => {
  await page.goto('/configuracoes/sistema-da-loja')
  await page.getByLabel('Endereço da API').fill(url)
  await page.getByLabel('Chave da API').fill(apiKey)
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(
    page.getByText(
      url ? 'Sistema da loja salvo.' : 'Sistema da loja desligado.'
    )
  ).toBeVisible()
}

const connectStoreSystem = async (page: Page, prices: Map<string, number>) => {
  const storeSystem = await startStoreSystem(prices)
  running.storeSystem = storeSystem
  await saveStoreSystem(page, storeSystem.url, API_KEY)
}

const running: { storeSystem?: { server: Server; url: string } } = {}

test.afterEach(async ({ page }) => {
  // The store system belongs to the whole instance, so the other tests must not reach it
  await saveStoreSystem(page, '')
  running.storeSystem?.server.close()
})

test('fills a scanned product with today’s price and refreshes every price', async ({
  page
}) => {
  test.slow()

  const run = Date.now()
  const rice = getTestCode(run)
  const beans = getTestCode(run, 1)
  const prices = new Map([[rice, 899]])
  const storeSystem = await startStoreSystem(prices)
  running.storeSystem = storeSystem

  await registerProduct(page, rice, 'Arroz do sistema')
  await registerProduct(page, beans, 'Feijão do sistema')

  await page.goto('/configuracoes/sistema-da-loja')
  await page.getByLabel('Endereço da API').fill(storeSystem.url)
  await page.getByLabel('Chave da API').fill(API_KEY)
  await page.getByRole('button', { name: 'Testar conexão' }).click()
  await expect(page.getByText('O sistema da loja respondeu.')).toBeVisible()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Sistema da loja salvo.')).toBeVisible()
  await expect(page.getByText('Há uma chave salva')).toBeVisible()

  await openEmptyOffer(page)
  const firstSlot = page.getByLabel('Produto 1', { exact: true })
  await firstSlot.fill(rice)
  await firstSlot.press('Enter')
  const ricePrice = page.getByLabel('Preço de Arroz do sistema (R$)')
  await expect(ricePrice).toHaveValue('8,99')
  await expect(page.getByText('Preço do dia no sistema da loja.')).toBeVisible()

  // The system doesn't price it yet, so the field waits for the store
  const secondSlot = page.getByLabel('Produto 2', { exact: true })
  await secondSlot.fill(beans)
  await secondSlot.press('Enter')
  const beansPrice = page.getByLabel('Preço de Feijão do sistema (R$)')
  await expect(beansPrice).toBeFocused()
  await beansPrice.fill('5,00')

  prices.set(rice, 949)
  prices.set(beans, 1299)
  await page.getByRole('button', { name: 'Atualizar preços' }).click()
  await expect(
    page.getByText('2 preços conferidos com o sistema da loja, 2 mudaram.')
  ).toBeVisible()
  await expect(ricePrice).toHaveValue('9,49')
  await expect(beansPrice).toHaveValue('12,99')
  await expect(page.getByText('Alterações não salvas')).toBeVisible()
})

test('checks the offer against the store system', async ({ page }) => {
  test.slow()

  const run = Date.now()
  const rice = getTestCode(run)
  const beans = getTestCode(run, 1)
  const prices = new Map([
    [rice, 899],
    [beans, 1299]
  ])
  const products = [
    [rice, 'Arroz conferido'],
    [beans, 'Feijão conferido']
  ]
  for (const [code, description] of products) {
    await registerProduct(page, code, description)
  }
  await connectStoreSystem(page, prices)

  await openEmptyOffer(page)
  for (const [index, [code, description]] of products.entries()) {
    const slot = page.getByLabel(`Produto ${index + 1}`, { exact: true })
    await slot.fill(code)
    await slot.press('Enter')
    await expect(page.getByLabel(`Preço de ${description} (R$)`)).toBeVisible()
  }
  const beansPrice = page.getByLabel('Preço de Feijão conferido (R$)')
  await expect(beansPrice).toHaveValue('12,99')
  await beansPrice.fill('11,99')

  await page.getByRole('button', { name: 'Conferir oferta' }).click()
  await expect(
    page.getByText(
      '1 ok e 1 com preço diferente. Veja o motivo em cada produto na arte 1.',
      { exact: true }
    )
  ).toBeVisible()
  const riceSlot = page.getByRole('group', { name: 'Produto 1' })
  const beansSlot = page.getByRole('group', { name: 'Produto 2' })
  await expect(
    riceSlot.getByText('Preço confere com o sistema da loja.')
  ).toBeVisible()
  await expect(beansSlot.getByText('Preço no caixa: R$ 12,99.')).toBeVisible()

  // A result stands only for the price that was checked
  await beansPrice.fill('12,99')
  await expect(beansSlot.getByText('Preço no caixa: R$ 12,99.')).toBeHidden()
  await expect(
    page.getByText(
      '1 ok. 1 produto mudou depois da conferência. Confira de novo.',
      { exact: true }
    )
  ).toBeVisible()
})

test('says what is missing before the store system is set up, and hides it for a store without one', async ({
  page
}) => {
  test.slow()

  await page.goto('/')
  const refresh = page.getByRole('button', { name: 'Atualizar preços' })
  await page.getByRole('button', { name: 'Conferir oferta' }).click()
  await expect(
    page.getByText('Falta configurar o sistema da loja')
  ).toBeVisible()
  await page.getByRole('link', { name: 'Abrir configurações' }).click()
  await expect(page).toHaveURL('/configuracoes/sistema-da-loja')

  const unused = page.getByRole('checkbox', {
    name: 'Não uso um sistema com API de produtos'
  })
  await unused.click()
  await expect(page.getByLabel('Endereço da API')).toBeDisabled()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(
    page.getByText('A oferta não mostra mais o sistema da loja.')
  ).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Gerar oferta' })).toBeVisible()
  await expect(refresh).toBeHidden()

  await page.goto('/configuracoes/sistema-da-loja')
  await unused.click()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await page.goto('/')
  await expect(refresh).toBeVisible()
})
