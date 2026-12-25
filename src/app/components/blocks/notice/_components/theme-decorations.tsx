import type { ArtSize } from '@/app/components/blocks/art/decoration-helpers'
import type { NoticeTheme } from '@/models/notice/notice'

import { CarnivalDecorations } from './carnival-decorations'
import { ChristmasDecorations } from './christmas-decorations'
import { EasterDecorations } from './easter-decorations'
import { HolidayDecorations } from './holiday-decorations'
import { JuneFestivalDecorations } from './june-festival-decorations'
import { NewYearDecorations } from './new-year-decorations'

type ThemeDecorationsProps = ArtSize & {
  theme: NoticeTheme
  greeting: boolean
}

export const ThemeDecorations = ({
  theme,
  greeting,
  ...size
}: ThemeDecorationsProps) => {
  switch (theme) {
    case 'christmas': {
      return <ChristmasDecorations {...size} greeting={greeting} />
    }
    case 'carnival': {
      return <CarnivalDecorations {...size} />
    }
    case 'easter': {
      return <EasterDecorations {...size} />
    }
    case 'holiday': {
      return <HolidayDecorations {...size} />
    }
    case 'june-festival': {
      return <JuneFestivalDecorations {...size} />
    }
    case 'new-year': {
      return <NewYearDecorations {...size} />
    }
    default: {
      return (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-45 -left-35 size-[620px] rounded-full bg-radial from-(--poster-accent-glow) to-transparent to-68%"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-30 -right-40 size-[520px] rounded-full bg-radial from-white/20 to-transparent to-70%"
          />
        </>
      )
    }
  }
}

const STRIPES =
  'repeating-linear-gradient(118deg, rgb(255 255 255 / 0.055) 0 46px, transparent 46px 96px), '

const RADIAL =
  'radial-gradient(120% 70% at 50% 0%, var(--poster-primary-bright) 0%, var(--poster-primary) 55%, var(--poster-primary-deep) 100%)'

const STRIPED_THEMES: Set<NoticeTheme> = new Set(['store', 'holiday'])

export const getThemeBackground = (theme: NoticeTheme) =>
  STRIPED_THEMES.has(theme)
    ? `${STRIPES}radial-gradient(130% 78% at 50% -6%, var(--poster-primary-light) 0%, var(--poster-primary-bright) 38%, var(--poster-primary) 70%, var(--poster-primary-deep) 100%)`
    : RADIAL
