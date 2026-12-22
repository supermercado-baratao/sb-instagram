import type { Metadata } from 'next'
import { connection } from 'next/server'

import { AppLayout } from '@/app/components/layouts/app'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { catalogModel } from '@/models/catalog/model'
import { fontModel } from '@/models/font/model'
import { signModel } from '@/models/sign/model'

import { SignEditor } from './_components/sign-editor'

export const metadata: Metadata = { title: 'Placas' }

const SignsPage = async () => {
  await connection()
  const { brand, templates } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="flex w-full flex-1 flex-col px-4 py-10 sm:px-6">
        <SignEditor
          templates={templates}
          settings={signModel.findSettings(database)}
          version={signModel.findVersion(database)}
          initialList={
            signModel.findCurrent(database) ?? {
              combineSizes: true,
              signs: []
            }
          }
          noEanImages={await catalogModel.listNoEanImages()}
          fonts={fontModel.list(database)}
        />
      </main>
    </AppLayout>
  )
}

export default SignsPage
