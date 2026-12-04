'use client'

import { cn } from 'cn'
import { useRef } from 'react'

import { NoticePoster } from '@/app/components/blocks/notice'
import { usePosterFitScale } from '@/app/hooks/use-poster-fit-scale'
import type { NoticeContent } from '@/models/notice/notice'
import {
  type Brand,
  getPosterFormatSize,
  type PosterTemplate
} from '@/models/poster/poster'

type NoticeStageProps = {
  brand: Brand
  template: PosterTemplate
  content: NoticeContent
  className?: string
}

export const NoticeStage = ({
  brand,
  template,
  content,
  className
}: NoticeStageProps) => {
  const stage = useRef<HTMLDivElement>(null)
  const scale = usePosterFitScale(stage, getPosterFormatSize(content.format))

  return (
    <div
      ref={stage}
      className={cn(
        'flex min-h-0 items-center justify-center overflow-hidden',
        className
      )}
    >
      {scale > 0 && (
        <div style={{ zoom: scale }}>
          <NoticePoster brand={brand} template={template} content={content} />
        </div>
      )}
    </div>
  )
}
