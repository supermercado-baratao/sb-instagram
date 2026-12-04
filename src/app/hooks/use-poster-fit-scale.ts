import { type RefObject, useEffect, useState } from 'react'

import { POSTER_SIZE } from '@/constants/poster'
import { getPosterFitScale } from '@/models/poster/poster'

export const usePosterFitScale = (
  stage: RefObject<HTMLElement | null>,
  { width, height } = POSTER_SIZE
) => {
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setScale(getPosterFitScale(entry.contentRect, { width, height }))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [stage, width, height])

  return scale
}
