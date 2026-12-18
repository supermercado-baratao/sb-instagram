import { getFontUrl } from '@/app/helpers/font'
import {
  getFontFamily,
  getFontFormat,
  type StoreFont
} from '@/models/font/font'

type SignFontFacesProps = {
  fonts: Pick<StoreFont, 'id' | 'fileName'>[]
}

// The store's fonts, served by the instance, so the renderer's Chromium draws them too. A face
// only downloads once a sign uses it. `block` keeps the default font from showing in the PDF
export const SignFontFaces = ({ fonts }: SignFontFacesProps) => {
  const faces = fonts.flatMap(({ id, fileName }) => {
    const format = getFontFormat(fileName)
    return format
      ? [
          `@font-face { font-family: "${getFontFamily(id)}"; src: url("${getFontUrl(id)}") format("${format.format}"); font-display: block; }`
        ]
      : []
  })
  return faces.length > 0 ? <style>{faces.join('\n')}</style> : null
}
