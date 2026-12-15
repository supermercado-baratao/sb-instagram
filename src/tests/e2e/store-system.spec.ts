import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import { expect, type Page, test } from '@playwright/test'

import { openEmptyOffer } from './offer-helpers'

const API_KEY = 'e2e-key'

// Stands in for the store's management system (#154), answering only the prices of `prices`
const startStoreSystem = async (prices: Map<string, number>) => {
  const server = createServer((request, response) => {
    if (request.headers.authorization !== `Bearer ${API_KEY}`) {
      response.writeHead(401).end()
      return
    }
    if (request.url === '/health') {
      response.writeHead(200).end()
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
    const productCode = { code, unit: 'UN', quantity: 1 }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        matchedBy: 'id',
        matchedCode: productCode,
        product: {
          id: 1,
          description: code,
          shortDescription: code,
          unit: 'UN',
          codes: [productCode],
          store: {
            active: true,
            priceInCents: price,
            nextDayPriceInCents: price + 100,
            costInCents: 100
          }
        }
      })
    )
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
  await dialog.getByLabel('Descrição').fill(description)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${description} salvo`)).toBeVisible()
}

const saveStoreSystem = async (page: Page, url: string, apiKey = '') => {
  await page.goto('/configuracoes/sistema-da-loja')
  await page.getByLabel('Endereço da API').fill(url)
  await page.getByLabel('Chave da API').fill(apiKey)
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(
    page.getByText(
      url ? 'Sistema da loja salvo.' : 'Sistema da loja desligado.'
    )
  ).toBeVisible()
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
  const rice = `E2E-STORE-RICE-${run}`
  const beans = `E2E-STORE-BEANS-${run}`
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
  await page.getByRole('button', { name: 'Salvar' }).click()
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
