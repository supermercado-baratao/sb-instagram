import type { Metadata } from 'next'
import { connection } from 'next/server'

import { AppLayout } from '@/app/components/layouts/app'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { generationModel } from '@/models/generation/model'
import { listVoiceBlocks } from '@/models/generation/voice-audio'
import { offerModel } from '@/models/offer/model'
import { radioAdModel } from '@/models/radio-ad/model'
import { voiceModel } from '@/models/voice/model'

import { RadioAdForm } from './_components/radio-ad-form'

export const metadata: Metadata = { title: 'Locução' }

const RadioAdPage = async () => {
  await connection()
  const { brand } = requireBrandSettings()

  // Newest first, so the one just generated
  const generation = generationModel
    .list(database)
    .find(({ radioScript }) => listVoiceBlocks(radioScript).length > 0)

  return (
    <AppLayout brand={brand}>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-10 sm:px-6">
        <RadioAdForm
          offer={offerModel.findCurrent(database)}
          initialPronunciations={radioAdModel.listPronunciations(database)}
          initialRadioScript={radioAdModel.findTemplate(database)}
          version={radioAdModel.findVersion(database)}
          generation={
            generation && {
              id: generation.id,
              number: generation.number,
              hasAudio: generation.voiceAudios.length > 0
            }
          }
          hasVoiceKey={voiceModel.findSettings(database).hasApiKey}
        />
      </main>
    </AppLayout>
  )
}

export default RadioAdPage
