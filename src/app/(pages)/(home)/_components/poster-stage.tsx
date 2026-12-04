'use client'

import { cn } from 'cn'
import { useRef } from 'react'

import { Poster } from '@/app/components/blocks/poster'
import { getPosterOffer, getPosterProducts } from '@/app/helpers/offer-poster'
import { usePosterFitScale } from '@/app/hooks/use-poster-fit-scale'
import type { OfferContent } from '@/models/offer/offer'
import {
  type Brand,
  getPageTemplate,
  getPosterFormatSize,
  type PosterFormat,
  type PosterTemplate
} from '@/models/poster/poster'

export type PosterStageProps = {
  content: OfferContent
  brand: Brand
  templates: PosterTemplate[]
  photoVersion?: number
  index: number
  format: PosterFormat
  className?: string
}

export const PosterStage = ({
  content,
  brand,
  templates,
  photoVersion,
  index,
  format,
  className
}: PosterStageProps) => {
  const stage = useRef<HTMLDivElement>(null)
  const scale = usePosterFitScale(stage, getPosterFormatSize(format))
  const page = content.pages[index]
  const template = getPageTemplate(templates, page.templateId)

  return (
    <div
      ref={stage}
      className={cn(
        'flex min-h-0 items-center justify-center overflow-hidden',
        className
      )}
    >
      {template && scale > 0 && (
        <div style={{ zoom: scale }}>
          <Poster
            brand={brand}
            offer={getPosterOffer(content)}
            template={template}
            layout={page.layout}
            priceTagSize={page.priceTagSize}
            products={getPosterProducts(page.slots, photoVersion)}
            format={format}
          />
        </div>
      )}
    </div>
  )
}
