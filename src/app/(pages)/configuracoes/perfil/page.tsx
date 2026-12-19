import type { Metadata } from 'next'
import { connection } from 'next/server'

import { SettingsTabs } from '@/app/(pages)/configuracoes/_components/settings-tabs'
import { AppLayout } from '@/app/components/layouts/app'
import { PROFILE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { fontModel } from '@/models/font/model'
import { voiceModel } from '@/models/voice/model'

import { ProfilePanel } from './_components/profile-panel'

export const metadata: Metadata = { title: 'Perfil' }

const ProfilePage = async () => {
  await connection()
  const { brand } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-10 sm:px-6">
        <SettingsTabs current={PROFILE_SETTINGS_PATH}>
          <ProfilePanel
            fonts={fontModel.list(database)}
            voiceSettings={voiceModel.findSettings(database)}
          />
        </SettingsTabs>
      </main>
    </AppLayout>
  )
}

export default ProfilePage
