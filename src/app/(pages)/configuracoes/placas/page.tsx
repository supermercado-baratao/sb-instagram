import type { Metadata } from 'next'
import { connection } from 'next/server'

import { SettingsTabs } from '@/app/(pages)/configuracoes/_components/settings-tabs'
import { AppLayout } from '@/app/components/layouts/app'
import { SIGN_SETTINGS_PATH } from '@/app/helpers/navigation'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { signModel } from '@/models/sign/model'

import { SignSettingsForm } from './_components/sign-settings-form'

export const metadata: Metadata = { title: 'Configurações das placas' }

const SignSettingsPage = async () => {
  await connection()
  const { brand, templates } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-10 sm:px-6">
        <SettingsTabs current={SIGN_SETTINGS_PATH}>
          <SignSettingsForm
            templates={templates}
            initialSettings={signModel.findSettings(database)}
            version={signModel.findSettingsVersion(database)}
            usedSizeIds={signModel.listUsedSizes(database)}
          />
        </SettingsTabs>
      </main>
    </AppLayout>
  )
}

export default SignSettingsPage
