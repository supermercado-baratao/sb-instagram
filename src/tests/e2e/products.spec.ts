import { expect, test } from '@playwright/test'

import { getTestCode } from './codes'
import { openEmptyOffer } from './offer-helpers'

// A 1x1 red PNG, enough for the server to decode and resize
const PHOTO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64'
)

test('saves a scanned product and opens it in a dialog when it is scanned again', async ({
  page
}) => {
  // A reused e2e server keeps its data between runs, so each run uses a code it never saw
  const code = getTestCode(Date.now())
  const codeField = page.getByLabel('Buscar produto')
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  const leave = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })

  await page.goto('/produtos')
  await codeField.fill(code)
  await codeField.press('Enter')

  // No product has the internal code, so it may be a name: the list is filtered instead
  await expect(page).toHaveURL(/\?q=/)
  await page
    .getByRole('button', { name: `Cadastrar produto com o código ${code}` })
    .click()
  await expect(dialog.getByText('Código interno novo')).toBeVisible()
  await dialog.getByLabel('Descrição', { exact: true }).fill('Picanha bovina')
  await dialog.getByLabel('Unidade', { exact: true }).fill('1 kg')
  await dialog.getByLabel('Enviar foto').setInputFiles({
    name: 'picanha.png',
    mimeType: 'image/png',
    buffer: PHOTO
  })
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  await expect(page.getByText('Picanha bovina salvo')).toBeVisible()
  await expect(codeField).toBeFocused()

  await codeField.fill(code)
  await codeField.press('Enter')

  await expect(editDialog.getByText('Produto já cadastrado')).toBeVisible()
  await expect(editDialog.getByLabel('Descrição', { exact: true })).toHaveValue(
    'Picanha bovina'
  )
  await expect(editDialog.getByLabel('Unidade', { exact: true })).toHaveValue(
    '1 kg'
  )
  await expect(
    editDialog.getByAltText('Foto do produto Picanha bovina')
  ).toHaveJSProperty('naturalWidth', 1)

  // Closing with changes asks first: staying keeps them, leaving drops them
  await editDialog.getByLabel('Unidade', { exact: true }).fill('500 g')
  await page.keyboard.press('Escape')
  await leave.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(editDialog.getByLabel('Unidade', { exact: true })).toHaveValue(
    '500 g'
  )
  await editDialog.getByRole('button', { name: 'Fechar' }).click()
  await leave.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(editDialog).toBeHidden()
  await expect(codeField).toBeFocused()

  await codeField.fill(code)
  await codeField.press('Enter')
  await expect(editDialog.getByLabel('Unidade', { exact: true })).toHaveValue(
    '1 kg'
  )
  await editDialog.getByLabel('Unidade', { exact: true }).fill('500 g')
  await editDialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(editDialog).toBeHidden()
  // The first notice is still fading out
  await expect(
    page.getByText('Picanha bovina salvo. Bipe o próximo código.').last()
  ).toBeVisible()
  await expect(codeField).toBeFocused()
})

test('finds a saved product by name and opens it from the list', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const name = `Alcatra ${code}`
  const codeField = page.getByLabel('Buscar produto')
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialog.getByLabel('Código de barras ou código interno').fill(code)
  await dialog.getByLabel('Código de barras ou código interno').press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await codeField.fill(name.toUpperCase())
  await codeField.press('Enter')

  await expect(page).toHaveURL(/\?q=/)
  await expect(page.getByText('1 produto', { exact: true })).toBeVisible()
  const row = page.getByRole('button', { name: new RegExp(`^${name}`) })
  await row.click()

  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  await expect(editDialog.getByText('Produto já cadastrado')).toBeVisible()
  await expect(editDialog.getByLabel('Descrição', { exact: true })).toHaveValue(
    name
  )
  await expect(
    editDialog.getByLabel('Descrição', { exact: true })
  ).toBeFocused()

  // Nothing changed, so it closes without asking and the focus goes back to the row
  await page.keyboard.press('Escape')
  await expect(editDialog).toBeHidden()
  await expect(row).toBeFocused()
})

test('registers a product from the create dialog', async ({ page }) => {
  const code = getTestCode(Date.now())
  const name = `Maminha ${code}`

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()

  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const codeField = dialog.getByLabel('Código de barras ou código interno')
  await expect(codeField).toBeFocused()
  await codeField.fill(code)
  await codeField.press('Enter')

  await expect(dialog.getByText('Código interno novo')).toBeVisible()
  await expect(dialog.getByLabel('Descrição', { exact: true })).toBeFocused()
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()
  await expect(page.getByLabel('Buscar produto')).toBeFocused()
  await expect(
    page.getByRole('button', { name: new RegExp(`^${name}`) })
  ).toBeVisible()
})

test('opens the registered product when its code is typed in the create dialog', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const name = `Contrafilé ${code}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const dialogCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(code)
  await dialogCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(code)
  await dialogCode.press('Enter')
  await expect(
    dialog.getByText(`Este código já está cadastrado em ${name}.`)
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Abrir produto cadastrado' }).click()

  await expect(dialog).toBeHidden()
  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  await expect(editDialog.getByLabel('Descrição', { exact: true })).toHaveValue(
    name
  )
  await expect(
    editDialog.getByLabel('Descrição', { exact: true })
  ).toBeFocused()

  await editDialog.press('Escape')
  await expect(editDialog).toBeHidden()
  await expect(
    page.getByRole('button', { name: 'Cadastrar produto' })
  ).toBeFocused()
})

test('asks before replacing a product registered again with other data', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const name = `Cupim ${code}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const codeField = dialog.getByLabel('Código de barras ou código interno')

  const register = async (productName: string) => {
    await page.getByRole('button', { name: 'Cadastrar produto' }).click()
    await codeField.fill(code)
    await codeField.press('Enter')
    await dialog.getByLabel('Descrição', { exact: true }).fill(productName)
    await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  }

  await page.goto('/produtos')
  await register(name)
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await register(name)
  await expect(dialog).toBeHidden()
  await expect(
    page.getByText(`${name} já estava cadastrado, e nenhum dado mudou.`)
  ).toBeVisible()

  await register(`${name} especial`)
  const confirm = page.getByRole('alertdialog', {
    name: 'Substituir os dados do produto?'
  })
  await expect(confirm.getByRole('listitem')).toHaveText([
    `Descrição:${name}passa a ser${name} especial`
  ])
  await confirm.getByRole('button', { name: 'Substituir' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByText(`${name} especial salvo`)).toBeVisible()
})

test('chooses between a single product and a group with the same code', async ({
  page
}) => {
  test.slow()
  const stamp = Date.now()
  // Sorted after fennel's, as the codes list shows them
  const lavender = getTestCode(stamp, 1)
  const fennel = getTestCode(stamp)
  const single = `Sabonete lavanda ${stamp}`
  const group = `Sabonete fragrâncias ${stamp}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const dialogCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(lavender)
  await dialogCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(single)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText(`${single} salvo`)).toBeVisible()

  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(lavender)
  await dialogCode.press('Enter')
  await expect(
    dialog.getByText(`Este código já está cadastrado em ${single}.`)
  ).toBeVisible()
  await dialog.getByLabel('Descrição', { exact: true }).fill(group)
  await dialog.getByLabel('Adicionar código').fill(fennel)
  await dialog.getByLabel('Adicionar código').press('Enter')
  await expect(
    dialog.getByRole('list', { name: 'Outros códigos' })
  ).toContainText(fennel)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText(`${group} salvo`)).toBeVisible()

  const codeField = page.getByLabel('Buscar produto')
  await codeField.fill(lavender)
  await codeField.press('Enter')
  const choice = page.getByRole('dialog', { name: 'Escolha o produto' })
  await expect(choice.getByRole('button')).toHaveText([
    new RegExp(`^${single}`),
    new RegExp(`^${group}`),
    'Fechar'
  ])
  await choice.getByRole('button', { name: new RegExp(`^${group}`) }).click()

  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  await expect(editDialog.getByLabel('Descrição', { exact: true })).toHaveValue(
    group
  )
  await expect(
    editDialog.getByLabel('Descrição', { exact: true })
  ).toBeFocused()
  await expect(editDialog.getByRole('list', { name: 'Códigos' })).toHaveText(
    new RegExp(`${fennel}.*${lavender}`)
  )
  await page.keyboard.press('Escape')
  await expect(editDialog).toBeHidden()

  await openEmptyOffer(page)
  const slotCode = page.getByLabel('Produto 1', { exact: true })
  await slotCode.fill(lavender)
  await slotCode.press('Enter')
  await choice.getByRole('button', { name: new RegExp(`^${single}`) }).click()

  await expect(page.getByLabel(`Preço de ${single} (R$)`)).toBeFocused()
})

test('merges two products and finds the kept one by the merged code', async ({
  page
}) => {
  test.slow()
  const stamp = Date.now()
  // Sorted after fennel's, as the codes list shows them
  const lavender = getTestCode(stamp, 1)
  const fennel = getTestCode(stamp)
  const kept = `Sabonete lavanda ${stamp}`
  const merged = `Sabonete erva-doce ${stamp}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const dialogCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  for (const [code, name] of [
    [lavender, kept],
    [fennel, merged]
  ]) {
    await page.getByRole('button', { name: 'Cadastrar produto' }).click()
    await dialogCode.fill(code)
    await dialogCode.press('Enter')
    await dialog.getByLabel('Descrição', { exact: true }).fill(name)
    await dialog.getByRole('button', { name: 'Salvar produto' }).click()
    await expect(page.getByText(`${name} salvo`)).toBeVisible()
  }

  const codeField = page.getByLabel('Buscar produto')
  // A bare 13-digit stamp may pass as an EAN, which opens the form, and a space always searches
  await codeField.fill(`Sabonete ${stamp}`)
  await codeField.press('Enter')
  await expect(page.getByText('2 produtos', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: `Selecionar ${kept}` }).click()
  await page.getByRole('checkbox', { name: `Selecionar ${merged}` }).click()
  await page.getByRole('button', { name: 'Mesclar' }).click()

  const confirm = page.getByRole('alertdialog', { name: 'Mesclar 2 produtos?' })
  await confirm.getByRole('radio', { name: new RegExp(kept) }).click()
  await expect(
    confirm.getByText(`Códigos que passam para ele: ${fennel}.`)
  ).toBeVisible()
  await confirm.getByRole('button', { name: 'Mesclar' }).click()
  await expect(page.getByText(`Produtos mesclados em ${kept}.`)).toBeVisible()
  await expect(page.getByText('1 produto', { exact: true })).toBeVisible()

  await codeField.fill(fennel)
  await codeField.press('Enter')
  const editDialog = page.getByRole('dialog', { name: 'Editar produto' })
  await expect(editDialog.getByLabel('Descrição', { exact: true })).toHaveValue(
    kept
  )
  await expect(editDialog.getByRole('list', { name: 'Códigos' })).toHaveText(
    new RegExp(`${fennel}.*${lavender}`)
  )
})

test('adds a new code to an existing product from the create dialog', async ({
  page
}) => {
  const stamp = Date.now()
  const code = getTestCode(stamp)
  const variation = getTestCode(stamp, 1)
  const name = `Amaciante ${stamp}`
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const dialogCode = dialog.getByLabel('Código de barras ou código interno')

  await page.goto('/produtos')
  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(code)
  await dialogCode.press('Enter')
  await dialog.getByLabel('Descrição', { exact: true }).fill(name)
  await dialog.getByRole('button', { name: 'Salvar produto' }).click()
  await expect(page.getByText(`${name} salvo`)).toBeVisible()

  await page.getByRole('button', { name: 'Cadastrar produto' }).click()
  await dialogCode.fill(variation)
  await dialogCode.press('Enter')
  await dialog
    .getByRole('button', { name: 'Adicionar a um produto existente' })
    .click()
  await dialog
    .getByLabel(`Adicionar o código ${variation} ao produto`)
    .fill(name)
  await page.getByRole('option', { name: new RegExp(name) }).click()
  await expect(dialog).toBeHidden()
  // The previous notice for the same product is still fading out
  await expect(page.getByText(`${name} salvo`).last()).toBeVisible()

  const codeField = page.getByLabel('Buscar produto')
  await codeField.fill(variation)
  await codeField.press('Enter')
  await expect(
    page
      .getByRole('dialog', { name: 'Editar produto' })
      .getByLabel('Descrição', { exact: true })
  ).toHaveValue(name)
})

test('asks before closing the create dialog with a typed code', async ({
  page
}) => {
  const code = getTestCode(Date.now())
  const dialog = page.getByRole('dialog', { name: 'Cadastrar produto' })
  const leave = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })

  await page.goto('/produtos')
  const create = page.getByRole('button', { name: 'Cadastrar produto' })
  const dialogCode = dialog.getByLabel('Código de barras ou código interno')
  await create.click()
  await expect(dialogCode).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await create.click()
  await expect(dialogCode).toBeFocused()
  await dialogCode.fill(code)
  await page.keyboard.press('Escape')
  await leave.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(dialogCode).toHaveValue(code)
  await page.keyboard.press('Escape')
  await leave.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(dialog).toBeHidden()
  await expect(create).toBeFocused()
})
