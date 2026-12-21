import type { Metadata } from 'next'
import { connection } from 'next/server'

import { OfferTabs } from '@/app/components/blocks/offer/offer-tabs'
import { AppLayout } from '@/app/components/layouts/app'
import {
  GENERATIONS_HEADING_ID,
  GENERATIONS_PATH
} from '@/app/helpers/generation'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { generationModel } from '@/models/generation/model'
import { trackModel } from '@/models/track/model'
import { voiceModel } from '@/models/voice/model'

import { GenerationList } from './_components/generation-list'
import { ImportGenerationButton } from './_components/import-generation-button'

export const metadata: Metadata = { title: 'Ofertas geradas' }

const GenerationsPage = async ({ searchParams }: PageProps<'/historico'>) => {
  await connection()
  const { audio } = await searchParams
  const { brand } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="flex w-full flex-1 flex-col px-4 py-10 sm:px-6">
        <OfferTabs current={GENERATIONS_PATH}>
          <div className="flex max-w-3xl flex-col gap-8">
            <header className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h1
                  id={GENERATIONS_HEADING_ID}
                  tabIndex={-1}
                  className="text-2xl font-semibold tracking-tight outline-none"
                >
                  Ofertas geradas
                </h1>
                <p className="text-sm text-muted-foreground">
                  Cada oferta gerada guarda as artes, o PDF e a locução como
                  estavam ao gerar. Mudar a oferta, um produto ou a marca depois
                  não altera as que já foram geradas.
                </p>
              </div>
              <ImportGenerationButton />
            </header>
            <GenerationList
              generations={generationModel.list(database)}
              voiceSettings={voiceModel.findSettings(database)}
              hasTracks={trackModel.list(database).length > 0}
              voiceGenerationId={
                generationModel.findById(database, Number(audio))?.id
              }
            />
          </div>
        </OfferTabs>
      </main>
    </AppLayout>
  )
}

export default GenerationsPage
