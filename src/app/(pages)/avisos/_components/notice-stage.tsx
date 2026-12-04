'use client'

import { cn } from 'cn'
import { useEffect, useRef, useState } from 'react'

import { NoticePoster } from '@/app/components/blocks/notice'
import { getNoticeSize, type NoticeContent } from '@/models/notice/notice'
import type { Brand, PosterTemplate } from '@/models/poster/poster'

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
  const [box, setBox] = useState<{ width: number; height: number }>()
  const size = getNoticeSize(content.format)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setBox({
        width: entry.contentRect.width,
        height: entry.contentRect.height
      })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const scale = box
    ? Math.min(1, box.width / size.width, box.height / size.height)
    : 0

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
