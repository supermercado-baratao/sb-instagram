import { getSignColors, type SignColors } from '@/models/sign/colors'
import { DEFAULT_SIGN_FACES } from '@/models/sign/profile'
import { getSignSheets, type SignSheetPlan } from '@/models/sign/sheets'
import type { SignStyle } from '@/models/sign/sign'
import {
  getSignSize,
  getSignsPerSheet,
  type SignSize
} from '@/models/sign/size'

import type { PriceSignProps } from './index'
import type { SheetSign } from './sign-sheet'

type Sample = Pick<PriceSignProps, 'text' | 'priceInCents'>

const regularSamples: Sample[] = [
  {
    text: { name: 'Lava roupas em pó', brand: 'Omo', unit: '700g' },
    priceInCents: 1398
  },
  {
    text: { name: 'Sidra', brand: 'Líder', unit: '660ml' },
    priceInCents: 1148
  },
  { text: { name: 'Presunto', brand: '', unit: 'Kg' }, priceInCents: 1998 },
  {
    text: {
      name: 'Papel higiênico folha dupla',
      brand: 'Velud',
      unit: '24 rolos de 30m'
    },
    priceInCents: 3490
  }
]

const promotionSamples: Sample[] = [
  {
    text: { name: 'Café almofada', brand: 'Bahia', unit: '250g' },
    priceInCents: 1085
  },
  {
    text: { name: 'Leite em pó integral', brand: 'Aurora', unit: '750g' },
    priceInCents: 2690
  },
  {
    text: { name: 'Tempero alho e sal', brand: 'Sabor a Mi', unit: '300g' },
    priceInCents: 398
  },
  {
    text: { name: 'Biscoito amanteigado', brand: 'Triunfo', unit: '248g' },
    priceInCents: 548
  }
]

type SampleSign = Omit<SheetSign, 'size'> & { size: string; copies: 1 }

export const getSampleSigns = (
  size: string,
  style: SignStyle,
  count: number,
  colors: SignColors
): SampleSign[] => {
  const samples = style === 'regular' ? regularSamples : promotionSamples
  return Array.from({ length: count }, (_, index) => ({
    ...samples[index % samples.length],
    colors,
    faces: DEFAULT_SIGN_FACES,
    style,
    banner: index === 1 ? 'OFERTA' : 'PROMOÇÃO',
    size,
    copies: 1
  }))
}

export const getSampleSheets = (
  signs: SampleSign[],
  sizes: SignSize[],
  combineSizes: boolean
): SignSheetPlan<SheetSign>[] =>
  getSignSheets(signs, sizes, { combineSizes }).map((sheet) => ({
    ...sheet,
    signs: sheet.signs.map(({ sign, ...place }) => ({
      ...place,
      sign: { ...sign, size: getSignSize(sizes, sign.size) }
    }))
  }))

// A full sheet of the size, with sample products, to check the art and the measures
export const getSampleSheet = (
  size: SignSize,
  style: SignStyle,
  colors: SignColors = getSignColors(undefined, undefined)
) =>
  getSampleSheets(
    getSampleSigns(size.id, style, getSignsPerSheet(size), colors),
    [size],
    false
  )[0]
