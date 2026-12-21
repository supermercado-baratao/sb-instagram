import type { Metadata } from 'next'
import { connection } from 'next/server'

import { SettingsTabs } from '@/app/(pages)/configuracoes/_components/settings-tabs'
import { AppLayout } from '@/app/components/layouts/app'
import { VOICE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { trackModel } from '@/models/track/model'
import { voiceModel } from '@/models/voice/model'

import { TracksPanel } from './_components/tracks-panel'
import { VoiceSettingsForm } from './_components/voice-settings-form'

export const metadata: Metadata = { title: 'Configurações da locução' }

const VoiceSettingsPage = async () => {
  await connection()
  const { brand } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-10 sm:px-6">
        <SettingsTabs current={VOICE_SETTINGS_PATH}>
          <div className="flex flex-col gap-12">
            <VoiceSettingsForm
              initialSettings={voiceModel.findSettings(database)}
            />
            <TracksPanel tracks={trackModel.list(database)} />
          </div>
        </SettingsTabs>
      </main>
    </AppLayout>
  )
}

export default VoiceSettingsPage
