import { formatPrice } from '@/models/offer/offer'
import type { SignText } from '@/models/product/product'
import type { SignColors } from '@/models/sign/colors'
import type { SignFaces } from '@/models/sign/profile'
import { type SignBanner, type SignStyle, toSignCase } from '@/models/sign/sign'
import { getSignDimensions, type SignSize } from '@/models/sign/size'

import { type Box, SignLine } from './_components/sign-line'
import { SignPrice } from './_components/sign-price'

export type PriceSignProps = {
  text: SignText
  priceInCents: number
  style: SignStyle
  banner: SignBanner
  size: SignSize
  colors: SignColors
  faces: SignFaces
}

type Section = {
  kind: 'gap' | 'name' | 'brand' | 'price' | 'banner'
  units: number
}

type Variant = 'regular' | 'regularNoBrand' | 'promotion'

// The rows of the store's LibreOffice templates, in units of the same height whatever the
// size: 40 down a sign, and 26 down a strip, which has the price on the right
const boxSections: Record<Variant, Section[]> = {
  regular: [
    { kind: 'name', units: 5 },
    { kind: 'gap', units: 1 },
    { kind: 'brand', units: 7 },
    { kind: 'gap', units: 1 },
    { kind: 'price', units: 26 }
  ],
  regularNoBrand: [
    { kind: 'name', units: 10 },
    { kind: 'gap', units: 2 },
    { kind: 'price', units: 28 }
  ],
  promotion: [
    { kind: 'banner', units: 10 },
    { kind: 'gap', units: 1 },
    { kind: 'name', units: 4 },
    { kind: 'gap', units: 1 },
    { kind: 'price', units: 24 }
  ]
}

const stripSections: Record<Variant, Section[]> = {
  regular: [
    { kind: 'name', units: 10 },
    { kind: 'gap', units: 2 },
    { kind: 'brand', units: 14 }
  ],
  regularNoBrand: [
    { kind: 'gap', units: 3 },
    { kind: 'name', units: 20 },
    { kind: 'gap', units: 3 }
  ],
  promotion: [
    { kind: 'banner', units: 15 },
    { kind: 'gap', units: 1 },
    { kind: 'name', units: 10 }
  ]
}

// Shares of a strip's width
const STRIP_TEXT_WIDTH = 0.564
const STRIP_PRICE_X = 0.575

const getVariant = (style: SignStyle, brand: string): Variant => {
  if (style === 'promotion') return 'promotion'
  return brand ? 'regular' : 'regularNoBrand'
}

const stackSections = (sections: Section[], area: Box) => {
  const unit =
    area.height / sections.reduce((total, { units }) => total + units, 0)
  let y = area.y
  return {
    unit,
    sections: sections.map(({ kind, units }) => {
      const box = { x: area.x, y, width: area.width, height: units * unit }
      y += box.height
      return { kind, box }
    })
  }
}

export const PriceSign = ({
  text,
  priceInCents,
  style,
  banner,
  size,
  colors,
  faces
}: PriceSignProps) => {
  const { width, height } = getSignDimensions(size)
  const { padding } = size
  const inner = {
    x: padding,
    y: padding,
    width: width - padding * 2,
    height: height - padding * 2
  }
  const name = toSignCase(text.name)
  const brand = toSignCase(text.brand)
  const variant = getVariant(style, brand)
  const promotion = style === 'promotion'

  const strip = size.layout === 'strip'
  const textArea = strip
    ? { ...inner, width: inner.width * STRIP_TEXT_WIDTH }
    : inner
  const { unit, sections } = stackSections(
    (strip ? stripSections : boxSections)[variant],
    textArea
  )
  const priceBox = strip
    ? {
        ...inner,
        x: inner.x + inner.width * STRIP_PRICE_X,
        width: inner.width * (1 - STRIP_PRICE_X)
      }
    : sections.find(({ kind }) => kind === 'price')?.box

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      className="block"
      role="img"
      aria-label={[
        promotion ? banner : '',
        name,
        brand,
        `R$ ${formatPrice(priceInCents)}`,
        text.unit ?? ''
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {sections.map(({ kind, box }) => {
        if (kind === 'name') {
          return (
            <SignLine
              key={kind}
              text={promotion ? [name, brand].filter(Boolean).join(' ') : name}
              font={promotion ? faces.promotionText : faces.text}
              box={box}
              fill={promotion ? colors.promotionName : colors.name}
            />
          )
        }
        if (kind === 'brand') {
          return (
            <SignLine
              key={kind}
              text={brand}
              font={faces.text}
              box={box}
              fill={colors.brand}
            />
          )
        }
        if (kind === 'banner') {
          return (
            <g key={kind}>
              <rect {...box} fill={colors.banner} />
              <SignLine
                text={banner}
                font={faces.text}
                box={{
                  x: box.x + unit,
                  y: box.y + unit,
                  width: box.width - unit * 2,
                  height: box.height - unit * 2
                }}
                fill={colors.bannerText}
              />
            </g>
          )
        }
        return null
      })}
      {priceBox && (
        <SignPrice
          priceInCents={priceInCents}
          unit={text.unit ?? ''}
          box={priceBox}
          font={faces.numbers}
          colors={colors}
        />
      )}
    </svg>
  )
}
