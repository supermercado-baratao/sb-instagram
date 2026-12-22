import { cn } from 'cn'

import type { SignSheetPlan } from '@/models/sign/sheets'
import { signColors } from '@/models/sign/sign'
import { getSheetSize, getSignDimensions } from '@/models/sign/size'

import { signBoldFont, signHeavyFont } from './fonts'
import { PriceSign, type PriceSignProps } from './index'

export type SheetSign = PriceSignProps & { highlighted?: boolean }

type SignSheetProps = {
  sheet: SignSheetPlan<SheetSign>
  className?: string
}

const toPercent = (value: number, total: number) => `${(value / total) * 100}%`

// One A4 sheet, drawn in proportion so the same markup fills the preview and the printed page.
// Each sign gets a thin line around it to cut along
export const SignSheet = ({ sheet, className }: SignSheetProps) => {
  const { width, height } = getSheetSize(sheet.orientation)

  return (
    <div
      className={cn(
        'relative bg-white',
        signHeavyFont.variable,
        signBoldFont.variable,
        className
      )}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {sheet.signs.map(({ sign, rotated, ...cell }, index) => {
        const { highlighted, ...props } = sign
        const own = getSignDimensions(sign.size)
        return (
          <div
            key={index}
            className="absolute"
            style={{
              left: toPercent(cell.x, width),
              top: toPercent(cell.y, height),
              width: toPercent(cell.width, width),
              height: toPercent(cell.height, height),
              outline: `0.5px solid ${signColors.cutLine}`
            }}
          >
            {rotated ? (
              <div
                className="absolute top-1/2 left-1/2 -translate-1/2 rotate-90"
                style={{
                  width: toPercent(own.width, cell.width),
                  height: toPercent(own.height, cell.height)
                }}
              >
                <PriceSign {...props} />
              </div>
            ) : (
              <PriceSign {...props} />
            )}
            {highlighted && (
              <div className="pointer-events-none absolute inset-0 ring-4 ring-blue-500" />
            )}
          </div>
        )
      })}
    </div>
  )
}
