import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'

import { SignSheet } from '@/app/components/blocks/sign/sign-sheet'
import { database } from '@/infra/database/client'
import { brandModel } from '@/models/brand/model'
import { getPageTemplate } from '@/models/poster/poster'
import { getSignText } from '@/models/product/product'
import { signModel } from '@/models/sign/model'
import { getSheetSize, getSignSize } from '@/models/sign/sign'
import { getSignSheets } from '@/models/sign/sign-list'

export const metadata: Metadata = {
  title: 'Impressão das placas',
  robots: { index: false }
}

// Printed to PDF by the renderer, one A4 sheet per page, so it has no header or controls. The
// signs keep their own margin inside, as in the store's templates, so the sheet has none
const SignPrint = async () => {
  await connection()
  const settings = brandModel.findSettings(database)
  const list = signModel.findCurrent(database)
  const template =
    settings && getPageTemplate(settings.templates, list?.templateId ?? '')
  if (!template || !list) notFound()
  const sheets = getSignSheets(list.signs)
  // What follows the last sheet (the root layout's Toaster) takes its page, since another named
  // page would break onto a blank sheet. The root layout's flex body makes Chromium shrink the
  // sheets when printing, so it goes back to a block
  const lastOrientation = getSignSize(
    sheets.at(-1)?.size ?? 'paisagem-1'
  ).orientation

  return (
    // A wrapper, so the root layout's Toaster after it doesn't make the last sheet break onto a blank one
    <div>
      <style>
        {`@page landscape { size: A4 landscape; margin: 0; } @page portrait { size: A4 portrait; margin: 0; } body { display: block; page: ${lastOrientation}; }`}
      </style>
      {sheets.map((sheet, index) => {
        const size = getSignSize(sheet.size)
        const { width, height } = getSheetSize(size.orientation)
        return (
          <section
            key={index}
            className="overflow-hidden not-last:break-after-page"
            style={{
              width: `${width}mm`,
              height: `${height}mm`,
              // Named pages, so landscape and portrait sheets share one PDF
              page: size.orientation
            }}
          >
            <SignSheet
              size={size}
              className="w-full"
              signs={sheet.signs.map((sign) => ({
                text: getSignText(sign.product),
                priceInCents: sign.priceInCents,
                style: sign.style,
                banner: sign.banner,
                colors: template.colors
              }))}
            />
          </section>
        )
      })}
    </div>
  )
}

export default SignPrint
