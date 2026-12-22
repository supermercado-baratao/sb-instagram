import {
  getPriceTagDiameter,
  type PriceTagSize,
  splitPrice
} from '@/models/poster/poster'

import { FitText } from './fit-text'
import { posterPlaceholders } from './placeholders'

type PriceTagProps = {
  priceInCents: number
  unit: string
  size: PriceTagSize
  scale: number
}

// The boxes below are drawn for this diameter, and every size scales the whole tag from it
const BASE_DIAMETER = 140
const DECIMAL_BOX = { width: 40, height: 36, fontSize: 30 }
const UNIT_BOX = { width: 38, height: 28, fontSize: 18 }
const CURRENCY_BOX = { width: 12, height: 22, fontSize: 18 }
const INTEGER_BOX = {
  width: 56,
  height: DECIMAL_BOX.height + UNIT_BOX.height,
  fontSize: 66
}

export const PriceTag = ({
  priceInCents,
  unit,
  size,
  scale
}: PriceTagProps) => {
  const { integer, decimal } = splitPrice(priceInCents)
  const label = `R$ ${integer},${decimal} ${unit || posterPlaceholders.unit}`

  return (
    <div
      role="img"
      aria-label={label}
      className="absolute top-1.5 right-1.5 flex origin-top-right items-center justify-center rounded-full border-2 border-(--poster-accent) bg-(--poster-price-tag)/90 leading-none shadow-[0_4px_10px_var(--poster-shadow)]"
      style={{
        width: BASE_DIAMETER,
        height: BASE_DIAMETER,
        scale: (scale * getPriceTagDiameter(size)) / BASE_DIAMETER
      }}
    >
      <div className="flex items-center gap-0.5 font-(family-name:--font-poster-heading)">
        <FitText
          text="R$"
          className="fill-(--poster-price-details)"
          {...CURRENCY_BOX}
        />
        <FitText
          text={integer}
          className="fill-(--poster-price)"
          {...INTEGER_BOX}
        />
        <div className="flex flex-col items-center">
          <FitText
            text={`,${decimal}`}
            className="fill-(--poster-price)"
            {...DECIMAL_BOX}
          />
          <FitText
            text={unit || posterPlaceholders.unit}
            className="fill-(--poster-price-details) font-(family-name:--font-poster-body) font-bold"
            {...UNIT_BOX}
          />
        </div>
      </div>
    </div>
  )
}
