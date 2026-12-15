import type { Metadata } from 'next'
import { connection } from 'next/server'

import { SettingsTabs } from '@/app/(pages)/configuracoes/_components/settings-tabs'
import { AppLayout } from '@/app/components/layouts/app'
import { STORE_SYSTEM_PATH } from '@/app/helpers/navigation'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { storeSystemModel } from '@/models/store-system/model'

import { StoreSystemForm } from './_components/store-system-form'

export const metadata: Metadata = { title: 'Sistema da loja' }

const StoreSystemPage = async () => {
  await connection()
  const { brand } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-10 sm:px-6">
        <SettingsTabs current={STORE_SYSTEM_PATH}>
          <StoreSystemForm
            initialSettings={storeSystemModel.findSettings(database)}
          />
        </SettingsTabs>
      </main>
    </AppLayout>
  )
}

export default StoreSystemPage
