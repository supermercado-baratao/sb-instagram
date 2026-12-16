import { cn } from 'cn'

import {
  getSheetCells,
  getSheetSize,
  signColors,
  type SignSize
} from '@/models/sign/sign'

import { signBoldFont, signHeavyFont } from './fonts'
import { PriceSign, type PriceSignProps } from './index'

type SignSheetProps = {
  size: SignSize
  signs: Omit<PriceSignProps, 'size'>[]
  className?: string
}

const toPercent = (value: number, total: number) => `${(value / total) * 100}%`

// One A4 sheet, drawn in proportion so the same markup fills the preview and the printed page.
// Each sign gets a thin line around it to cut along
export const SignSheet = ({ size, signs, className }: SignSheetProps) => {
  const sheet = getSheetSize(size.orientation)
  const cells = getSheetCells(size)

  return (
    <div
      className={cn(
        'relative bg-white',
        signHeavyFont.variable,
        signBoldFont.variable,
        className
      )}
      style={{ aspectRatio: `${sheet.width} / ${sheet.height}` }}
    >
      {signs.slice(0, cells.length).map((sign, index) => {
        const cell = cells[index]
        return (
          <div
            key={index}
            className="absolute"
            style={{
              left: toPercent(cell.x, sheet.width),
              top: toPercent(cell.y, sheet.height),
              width: toPercent(cell.width, sheet.width),
              height: toPercent(cell.height, sheet.height),
              outline: `0.5px solid ${signColors.cutLine}`
            }}
          >
            <PriceSign size={size} {...sign} />
          </div>
        )
      })}
    </div>
  )
}
