import { ImageOff } from 'lucide-react'

import { posterCharWidth } from '@/app/components/blocks/art/fonts'
import { fitFontSize } from '@/models/poster/fit-font-size'
import {
  type OfferProduct,
  type PosterLayoutConfig,
  type PriceTagSize,
  resolvePosterField
} from '@/models/poster/poster'

import { posterPlaceholders } from './placeholders'
import { PriceTag } from './price-tag'

type ProductCardProps = {
  product: OfferProduct
  layout: PosterLayoutConfig
  priceTagSize: PriceTagSize
  width: number
}

const CARD_PADDING = 10
const HORIZONTAL_IMAGE_SHARE = 0.48

export const ProductCard = ({
  product,
  layout,
  priceTagSize,
  width
}: ProductCardProps) => {
  const { scale, orientation } = layout
  const isHorizontal = orientation === 'horizontal'
  // The horizontal card gives the description a whole column, so it can grow past the card scale
  const textScale = isHorizontal ? scale * 1.25 : scale
  const labelPadding = 8 * textScale
  const contentWidth = width - CARD_PADDING * 2
  const labelWidth =
    (isHorizontal
      ? (contentWidth - 12) * (1 - HORIZONTAL_IMAGE_SHARE)
      : contentWidth) -
    labelPadding * 2

  const labelText = resolvePosterField(
    product.description,
    posterPlaceholders.description
  )
  const labelFontSize = fitFontSize({
    text: labelText ?? '',
    width: labelWidth,
    lines: 2,
    maxFontSize: 26 * textScale,
    minFontSize: 16 * textScale,
    charWidth: posterCharWidth.heading
  })

  const priceTag = (
    <PriceTag
      priceInCents={product.priceInCents}
      unit={product.unit}
      size={priceTagSize}
      scale={scale}
    />
  )

  return (
    <li
      className="relative flex min-h-0 bg-linear-to-b from-(--poster-card) to-(--poster-card-tint) shadow-[0_7px_0_var(--poster-shadow)]"
      style={{
        flexDirection: isHorizontal ? 'row' : 'column',
        gap: isHorizontal ? 12 : 8,
        padding: CARD_PADDING,
        borderRadius: 22 * scale
      }}
    >
      <div
        className="relative min-h-0 overflow-hidden bg-(--poster-card-tint)"
        style={{
          flex: isHorizontal ? `0 0 ${HORIZONTAL_IMAGE_SHARE * 100}%` : 1,
          borderRadius: 14 * scale
        }}
      >
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads and rewrites the URL, so the PNG could be captured before the photo arrives
          <img
            src={product.image}
            alt=""
            className="block size-full object-contain"
          />
        ) : (
          <div
            className="flex size-full flex-col items-center justify-center text-(--poster-card-text-deep)"
            style={{ gap: 6 * scale }}
          >
            <ImageOff size={40 * scale} strokeWidth={1.5} aria-hidden />
            <span
              className="font-semibold tracking-wide uppercase"
              style={{ fontSize: 14 * scale }}
            >
              Sem imagem
            </span>
          </div>
        )}
        {/* The horizontal card keeps the tag over the photo, so it never covers the description */}
        {isHorizontal && priceTag}
      </div>
      {!isHorizontal && priceTag}
      <div
        className="flex flex-col items-center justify-center bg-linear-to-b from-(--poster-label-bright) to-(--poster-label) text-center leading-none uppercase"
        style={{
          flex: isHorizontal ? 1 : 'none',
          minHeight: isHorizontal ? undefined : 88 * scale,
          borderRadius: 16 * scale,
          padding: `${6 * scale}px ${labelPadding}px`
        }}
      >
        {/* No line-clamp: its overflow clipping cuts the accents and cedillas of Anton, which reach
            past its line box */}
        {labelText && (
          <p
            className="w-full font-(family-name:--font-poster-heading) text-(--poster-label-text)"
            style={{ fontSize: labelFontSize, lineHeight: 1.15 }}
          >
            {labelText}
          </p>
        )}
      </div>
    </li>
  )
}
