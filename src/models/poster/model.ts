import 'server-only'

import { renderPosterPng } from '@/infra/poster-renderer'

import {
  DEFAULT_POSTER_FORMAT,
  getPosterFormatSize,
  isPosterFormat
} from './poster'

// Only the options the preview page takes reach it, since it needs nothing else
const renderPreview = (searchParams: URLSearchParams) => {
  const parameters = new URLSearchParams()
  for (const name of ['layout', 'preco', 'template', 'tema', 'formato']) {
    const value = searchParams.get(name)
    if (value) parameters.set(name, value)
  }
  const format = searchParams.get('formato')
  return renderPosterPng(
    `/preview/render?${parameters}`,
    getPosterFormatSize(isPosterFormat(format) ? format : DEFAULT_POSTER_FORMAT)
  )
}

export const posterModel = {
  renderPreview
}
