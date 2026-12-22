import type { Metadata } from 'next'

import { templates } from '@/app/(pages)/preview/_components/fixtures'
import {
  getSampleSheet,
  getSampleSheets,
  getSampleSigns
} from '@/app/components/blocks/sign/samples'
import { SignSheet } from '@/app/components/blocks/sign/sign-sheet'
import { getSignColors } from '@/models/sign/colors'
import { DEFAULT_SIGN_SIZES } from '@/models/sign/size'

export const metadata: Metadata = {
  title: 'Pré-visualização das placas'
}

const colors = getSignColors(templates[0], undefined)

// The sheets a half sign or a pair of strips share with quarters (#171)
const combinedSheets = getSampleSheets(
  [
    ...getSampleSigns('retrato-2', 'regular', 1, colors),
    ...getSampleSigns('faixa', 'promotion', 2, colors),
    ...getSampleSigns('paisagem-4', 'promotion', 4, colors)
  ],
  DEFAULT_SIGN_SIZES,
  true
)

const PreviewSigns = () => {
  return (
    <main className="flex flex-1 flex-col items-center gap-8 bg-muted p-4 sm:p-8">
      <h1 className="text-2xl font-semibold">Pré-visualização das placas</h1>
      {DEFAULT_SIGN_SIZES.map((size) => (
        <section key={size.id} className="flex w-full flex-col gap-4">
          <h2 className="text-center text-lg font-medium">{size.name}</h2>
          <div className="flex flex-wrap items-start justify-center gap-4">
            {(['regular', 'promotion'] as const).map((style) => {
              const sheet = getSampleSheet(size, style, colors)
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
