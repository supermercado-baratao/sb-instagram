import type { Metadata } from 'next'
import { connection } from 'next/server'

import { AppLayout } from '@/app/components/layouts/app'
import { getPosterBrand } from '@/app/helpers/brand-poster'
import { requireBrandSettings } from '@/entry/brand'
import { database } from '@/infra/database/client'
import { toLocalIsoDate } from '@/models/notice/dates'
import { noticeModel } from '@/models/notice/model'
import { getInitialNotice } from '@/models/notice/notice'

import { NoticeEditor } from './_components/notice-editor'

export const metadata: Metadata = { title: 'Avisos' }

const NoticesPage = async () => {
  await connection()
  const { brand, templates } = requireBrandSettings()

  return (
    <AppLayout brand={brand}>
      <main className="flex w-full flex-1 flex-col px-4 py-10 sm:px-6">
        <NoticeEditor
          brand={getPosterBrand(brand)}
          templates={templates}
          version={noticeModel.findVersion(database)}
          initialContent={
            noticeModel.findCurrent(database) ?? {
              ...getInitialNotice(toLocalIsoDate(new Date())),
              templateId: templates[0]?.id ?? ''
            }
          }
        />
      </main>
    </AppLayout>
  )
}

export default NoticesPage
