import { splitPrice } from '@/models/poster/poster'
import type { SignColors } from '@/models/sign/colors'
import { isShrunk, splitInTwoLines, UNIT_FIT } from '@/models/sign/fit-line'
import type { SignFace } from '@/models/sign/profile'

import { type Box, SignLine } from './sign-line'

type SignPriceProps = {
  priceInCents: number
  unit: string
  box: Box
  font: SignFace
  colors: Pick<SignColors, 'price' | 'priceDetails'>
}

// The frames of the store's LibreOffice templates, the same in every size. Across, as shares
// of the price's width: the reais, the cents and, under the cents, the comma and the unit.
// Down, in 26 units of the price's height: the cents take 18, a gap 1 and the unit 7
const columns = {
  integer: { x: 0.087, width: 0.453 },
  cents: { x: 0.566, width: 0.434 },
  comma: { x: 0.558, width: 0.07 },
  unit: { x: 0.645, width: 0.355 }
}
const ROWS = 26
const CENTS_ROWS = 18
const UNIT_ROWS = 7
const CURRENCY = { height: 0.12, width: 0.06, gap: 0.017 }
const UNIT_LINE_HEIGHT = 0.44
// The comma's ink takes two thirds of its advance, starting a fifth into it, and the frame is
// the ink's, so the advance is widened around it
const COMMA_INK = { share: 0.66, start: 0.18 }

type UnitLinesProps = { unit: string; box: Box; font: SignFace; fill: string }

const UnitLines = ({ unit, box, font, fill }: UnitLinesProps) => {
  const lines = isShrunk(unit, font.metrics, box, UNIT_FIT)
    ? splitInTwoLines(unit, font.metrics)
    : [unit]
  if (lines.length === 1) {
    return (
      <SignLine
        text={unit}
        font={font}
        box={box}
        fill={fill}
        limits={UNIT_FIT}
      />
    )
  }
  const lineHeight = box.height * UNIT_LINE_HEIGHT
  return lines.map((line, index) => (
    <SignLine
      key={line}
      text={line}
      font={font}
      box={{
        ...box,
        y: box.y + index * (box.height - lineHeight),
        height: lineHeight
      }}
      fill={fill}
      limits={UNIT_FIT}
    />
  ))
}

export const SignPrice = ({
  priceInCents,
  unit,
  box,
  font,
  colors
}: SignPriceProps) => {
  const { integer, decimal } = splitPrice(priceInCents)
  const row = box.height / ROWS
  const column = (share: { x: number; width: number }) => ({
    x: box.x + share.x * box.width,
    width: share.width * box.width
  })
  const bottomRow = {
    y: box.y + (ROWS - UNIT_ROWS) * row,
    height: UNIT_ROWS * row
  }
  const integerColumn = column(columns.integer)
  const currencyHeight = box.height * CURRENCY.height

  return (
    <g>
      <SignLine
        text="R$"
        font={font}
        box={{
          x: integerColumn.x - box.width * (CURRENCY.gap + CURRENCY.width),
          y: box.y + (box.height - currencyHeight) / 2,
          width: box.width * CURRENCY.width,
          height: currencyHeight
        }}
        fill={colors.priceDetails}
      />
      <SignLine
        text={integer}
        font={font}
        box={{ ...integerColumn, y: box.y, height: box.height }}
        align="end"
        fill={colors.price}
      />
      <SignLine
        text={decimal}
        font={font}
        box={{ ...column(columns.cents), y: box.y, height: CENTS_ROWS * row }}
        fill={colors.price}
      />
      <SignLine
        text=","
        font={font}
        box={{
          x:
            box.x +
            box.width *
              (columns.comma.x -
                (columns.comma.width / COMMA_INK.share) * COMMA_INK.start),
          width: (box.width * columns.comma.width) / COMMA_INK.share,
          ...bottomRow
        }}
        fill={colors.price}
      />
      <UnitLines
        unit={unit}
        box={{ ...column(columns.unit), ...bottomRow }}
        font={font}
        fill={colors.priceDetails}
      />
    </g>
  )
}
