import {
  DEFAULT_OFFER_THEME,
  DEFAULT_POSTER_FORMAT,
  DEFAULT_POSTER_LAYOUT,
  DEFAULT_PRICE_TAG_SIZE,
  getPageTemplate,
  isOfferTheme,
  isPosterFormat,
  isPosterLayout,
  isPriceTagSize
} from '@/models/poster/poster'

import { templates } from './fixtures'

type SearchParameters = Record<string, string | string[] | undefined>

export const getPreviewOptions = (parameters: SearchParameters) => {
  const requestedLayout = Number(parameters.layout)
  return {
    layout: isPosterLayout(requestedLayout)
      ? requestedLayout
      : DEFAULT_POSTER_LAYOUT,
    priceTagSize: isPriceTagSize(parameters.preco)
      ? parameters.preco
      : DEFAULT_PRICE_TAG_SIZE,
    template: getPageTemplate(templates, String(parameters.template)),
    theme: isOfferTheme(parameters.tema)
      ? parameters.tema
      : DEFAULT_OFFER_THEME,
    format: isPosterFormat(parameters.formato)
      ? parameters.formato
      : DEFAULT_POSTER_FORMAT
  }
}
