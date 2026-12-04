import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'

import { NoticePoster } from '@/app/components/blocks/notice'
import { getPosterBrand } from '@/app/helpers/brand-poster'
import { database } from '@/infra/database/client'
import { brandModel } from '@/models/brand/model'
import { parseNoticeContent } from '@/models/notice/schema'
import { getPageTemplate } from '@/models/poster/poster'

export const metadata: Metadata = {
  title: 'Aviso',
  robots: { index: false }
}

// Captured by the PNG route at the art's real size, so it has no zoom or controls around it
const NoticeRender = async ({ searchParams }: PageProps<'/avisos/render'>) => {
  await connection()
  const { dados } = await searchParams
  const content = parseNoticeContent(typeof dados === 'string' ? dados : null)
  const settings = brandModel.findSettings(database)
  const template =
    settings &&
    content &&
    getPageTemplate(settings.templates, content.templateId)
  if (!settings || !content || !template) notFound()

  return (
    <NoticePoster
      brand={getPosterBrand(settings.brand)}
      template={template}
      content={content}
    />
  )
}

export default NoticeRender
