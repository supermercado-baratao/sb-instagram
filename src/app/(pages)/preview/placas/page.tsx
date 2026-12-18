import type { Metadata } from 'next'

import { templates } from '@/app/(pages)/preview/_components/fixtures'
import type { PriceSignProps } from '@/app/components/blocks/sign'
import {
  type SheetSign,
  SignSheet
} from '@/app/components/blocks/sign/sign-sheet'
import { DEFAULT_SIGN_FACES } from '@/models/sign/profile'
import { getSignSheets } from '@/models/sign/sheets'
import {
  getSignSize,
  getSignsPerSheet,
  type SignSizeId,
  signSizes,
  type SignStyle
} from '@/models/sign/sign'

export const metadata: Metadata = {
  title: 'Pré-visualização das placas'
}

type Sample = Omit<
  PriceSignProps,
  'size' | 'colors' | 'style' | 'banner' | 'faces'
>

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

type SampleSign = Omit<SheetSign, 'size'> & { size: SignSizeId; copies: 1 }

const { colors } = templates[0]

const getSamples = (
  size: SignSizeId,
  style: SignStyle,
  count: number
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

const getSampleSheets = (signs: SampleSign[], combineSizes: boolean) =>
  getSignSheets(signs, { combineSizes }).map((sheet) => ({
    ...sheet,
    signs: sheet.signs.map(({ sign, ...place }) => ({
      ...place,
      sign: { ...sign, size: getSignSize(sign.size) }
    }))
  }))

// The sheets a half sign or a pair of strips share with quarters (#171)
const combinedSheets = getSampleSheets(
  [
    ...getSamples('retrato-2', 'regular', 1),
    ...getSamples('faixa', 'promotion', 2),
    ...getSamples('paisagem-4', 'promotion', 4)
  ],
  true
)

const PreviewSigns = () => {
  return (
    <main className="flex flex-1 flex-col items-center gap-8 bg-muted p-4 sm:p-8">
      <h1 className="text-2xl font-semibold">Pré-visualização das placas</h1>
      {signSizes.map((size) => (
        <section key={size.id} className="flex w-full flex-col gap-4">
          <h2 className="text-center text-lg font-medium">{size.name}</h2>
          <div className="flex flex-wrap items-start justify-center gap-4">
            {(['regular', 'promotion'] as const).map((style) => {
              const [sheet] = getSampleSheets(
                getSamples(size.id, style, getSignsPerSheet(size)),
                false
              )
              return (
                <SignSheet
                  key={style}
                  sheet={sheet}
                  className={size.orientation === 'landscape' ? 'w-xl' : 'w-sm'}
                />
              )
            })}
          </div>
        </section>
      ))}
      <section className="flex w-full flex-col gap-4">
        <h2 className="text-center text-lg font-medium">Tamanhos combinados</h2>
        <div className="flex flex-wrap items-start justify-center gap-4">
          {combinedSheets.map((sheet, index) => (
            <SignSheet key={index} sheet={sheet} className="w-xl" />
          ))}
        </div>
      </section>
    </main>
  )
}

export default PreviewSigns
