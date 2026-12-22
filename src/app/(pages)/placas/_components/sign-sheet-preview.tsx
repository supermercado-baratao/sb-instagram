'use client'

import { cn } from 'cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

import {
  type SheetSign,
  SignSheet
} from '@/app/components/blocks/sign/sign-sheet'
import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import type { StoreFont } from '@/models/font/font'
import type { PosterTemplate } from '@/models/poster/poster'
import { getSignText } from '@/models/product/product'
import { getSignTemplateColors } from '@/models/sign/colors'
import { getSignFaces } from '@/models/sign/profile'
import type { SignSettings } from '@/models/sign/settings'
import type { SignSheetPlan } from '@/models/sign/sheets'
import type { SignItem } from '@/models/sign/sign-list'
import { getSignSize } from '@/models/sign/size'

type PreviewSign = SignItem & { key: number }

type SignSheetPreviewProps = {
  id: string
  sheets: SignSheetPlan<PreviewSign>[]
  selectedKey: number | undefined
  // Changes each time a sign is picked in the list, even the same one again
  selection: number
  templates: PosterTemplate[]
  settings: SignSettings
  fonts: StoreFont[]
  combineSizes: boolean
  disabled: boolean
  onCombineSizesChange: (combineSizes: boolean) => void
}

const toSheet = (
  { orientation, signs }: SignSheetPlan<PreviewSign>,
  templates: PosterTemplate[],
  settings: SignSettings,
  fonts: StoreFont[],
  selectedKey?: number
): SignSheetPlan<SheetSign> => ({
  orientation,
  signs: signs.map(({ sign, ...place }) => ({
    ...place,
    sign: {
      text: getSignText(sign.product),
      priceInCents: sign.priceInCents,
      style: sign.style,
      banner: sign.banner,
      size: getSignSize(settings.sizes, sign.size),
      colors: getSignTemplateColors(
        templates,
        settings.colors,
        sign.templateId
      ),
      faces: getSignFaces(sign.profile, fonts),
      highlighted: sign.key === selectedKey
    }
  }))
})

const describeSheetSizes = (
  { signs }: SignSheetPlan<PreviewSign>,
  settings: SignSettings
) =>
  settings.sizes
    .filter(({ id }) => signs.some(({ sign }) => sign.size === id))
    .map(({ name }) => name)
    .join(' + ')

const findSheetOf = (sheets: SignSheetPlan<PreviewSign>[], key?: number) =>
  Math.max(
    0,
    sheets.findIndex(({ signs }) => signs.some(({ sign }) => sign.key === key))
  )

// The sheets as the PDF prints them, unsaved changes included, so a store sees where each sign
// lands before printing (#171)
export const SignSheetPreview = ({
  id,
  sheets,
  selectedKey,
  selection,
  templates,
  settings,
  fonts,
  combineSizes,
  disabled,
  onCombineSizesChange
}: SignSheetPreviewProps) => {
  // A sign picked in the list takes the preview to its sheet, until the store turns the page
  const [browsed, setBrowsed] = useState<{
    index: number
    key?: number
    selection: number
  }>()
  const index = Math.min(
    browsed?.selection === selection && browsed.key === selectedKey
      ? browsed.index
      : findSheetOf(sheets, selectedKey),
    sheets.length - 1
  )
  const sheet = sheets[index]
  const goTo = (next: number) =>
    setBrowsed({ index: next, key: selectedKey, selection })

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-start gap-3 text-sm">
        <Checkbox
          checked={combineSizes}
          disabled={disabled}
          onCheckedChange={onCombineSizesChange}
          className="mt-0.5"
          aria-labelledby={`${id}-combine`}
          aria-describedby={`${id}-combine-description`}
        />
        <span className="flex flex-col gap-0.5">
          <span id={`${id}-combine`} className="font-medium">
            Combinar tamanhos na mesma folha
          </span>
          <span
            id={`${id}-combine-description`}
            className="text-muted-foreground"
          >
            Uma placa de meia folha ou um par de faixas de gôndola que sobra
            divide a folha com duas placas de 4 por folha, girando a placa
            quando precisa.
          </span>
        </span>
      </label>

      {sheet ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <div aria-live="polite" className="flex flex-col">
              <p className="font-medium">
                Folha {index + 1} de {sheets.length}
              </p>
              <p className="text-sm text-muted-foreground">
                {describeSheetSizes(sheet, settings)}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label="Folha anterior"
                disabled={index === 0}
                focusableWhenDisabled
                onClick={() => goTo(index - 1)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Próxima folha"
                disabled={index === sheets.length - 1}
                focusableWhenDisabled
                onClick={() => goTo(index + 1)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
          <div className="rounded-lg bg-muted p-4">
            <SignSheet
              sheet={toSheet(sheet, templates, settings, fonts, selectedKey)}
              className={
                sheet.orientation === 'portrait'
                  ? 'mx-auto w-2/3 shadow-sm'
                  : 'w-full shadow-sm'
              }
            />
          </div>
          {sheets.length > 1 && (
            <ul
              aria-label="Folhas"
              className="flex gap-2 overflow-x-auto p-1 pb-2"
            >
              {sheets.map((thumbnail, thumbnailIndex) => (
                <li
                  key={thumbnailIndex}
                  className={cn(
                    'relative h-20 shrink-0 rounded-sm bg-muted p-1',
                    thumbnailIndex === index &&
                      'outline-2 outline-offset-2 outline-foreground'
                  )}
                >
                  <SignSheet
                    sheet={toSheet(thumbnail, templates, settings, fonts)}
                    className="h-full shadow-sm"
                  />
                  {/* Over the sheet rather than around it, since a button takes no block content */}
                  <button
                    type="button"
                    aria-label={`Folha ${thumbnailIndex + 1}: ${describeSheetSizes(thumbnail, settings)}`}
                    aria-current={thumbnailIndex === index ? 'true' : undefined}
                    className="absolute inset-0 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground"
                    onClick={() => goTo(thumbnailIndex)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="text-muted-foreground">
          As folhas aparecem aqui quando a lista tiver placas.
        </p>
      )}
    </div>
  )
}
