import type { StoreSystemMatch } from './schema'

// Today's price, the one at the checkout (#154). A product the store doesn't sell has none
export const getStorePrice = ({ product: { store } }: StoreSystemMatch) =>
  store?.active && store.priceInCents > 0 ? store.priceInCents : undefined

export type PriceRefreshCounts = {
  // Products the system priced, and those whose price it changed
  found: number
  changed: number
  // Not found, not sold by the store or inactive: they keep their price
  missing: number
  // The system failed on them, so they keep their price too
  failed: number
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

export const describePriceRefresh = ({
  found,
  changed,
  missing,
  failed
}: PriceRefreshCounts) => {
  const parts =
    found === 0
      ? ['Nenhum produto da oferta tem preço no sistema da loja.']
      : [
          `${plural(found, 'preço conferido', 'preços conferidos')} com o sistema da loja, ${
            changed === 0
              ? 'nenhum mudou'
              : `${changed} ${changed === 1 ? 'mudou' : 'mudaram'}`
          }.`
        ]
  if (found > 0 && missing > 0) {
    parts.push(
      `${plural(missing, 'produto não encontrado ou inativo manteve', 'produtos não encontrados ou inativos mantiveram')} o preço.`
    )
  }
  if (failed > 0) {
    parts.push(
      `Não foi possível consultar ${plural(failed, 'produto', 'produtos')}, que ${failed === 1 ? 'manteve' : 'mantiveram'} o preço.`
    )
  }
  return parts.join(' ')
}
