import { cn } from 'cn'

import {
  posterBodyFont,
  posterCharWidth,
  posterHeadingFont
} from '@/app/components/blocks/poster/_components/fonts'
import { InstagramMark } from '@/app/components/blocks/poster/_components/instagram-mark'
import { getPosterPalette } from '@/app/components/blocks/poster/_components/palette'
import {
  CHRISTMAS_TEMPLATE,
  getNoticeSize,
  type NoticeContent
} from '@/models/notice/notice'
import { fitFontSize } from '@/models/poster/fit-font-size'
import type { Brand, PosterTemplate } from '@/models/poster/poster'

import { ChristmasDecorations } from './_components/christmas-decorations'
import { DayList } from './_components/day-list'

type NoticePosterProps = {
  brand: Brand
  template: PosterTemplate
  content: NoticeContent
}

const PADDING_X = 48
// What the header, title and footer take, estimated with a two-line title, a message and the
// Instagram handle
const CONTENT_HEIGHT = 720

// Instagram covers about 250 px at the top and bottom of a story with the profile and the
// reply field, so the story keeps its content out of them
const formatLayouts = {
  feed: {
    paddingTop: 64,
    paddingBottom: 40,
    maxRowHeight: 200,
    oneColumnMax: 3
  },
  story: {
    paddingTop: 230,
    paddingBottom: 250,
    maxRowHeight: 250,
    oneColumnMax: 4
  }
}

export const NoticePoster = ({
  brand,
  template,
  content
}: NoticePosterProps) => {
  const size = getNoticeSize(content.format)
  const christmas = content.theme === 'christmas'
  const palette = getPosterPalette(christmas ? CHRISTMAS_TEMPLATE : template)
  const innerWidth = size.width - PADDING_X * 2

  const layout = formatLayouts[content.format]
  const bodyHeight =
    size.height - layout.paddingTop - layout.paddingBottom - CONTENT_HEIGHT

  const titleFontSize = fitFontSize({
    text: content.title.toUpperCase(),
    width: innerWidth,
    lines: 2,
    maxFontSize: 120,
    minFontSize: 64,
    charWidth: posterCharWidth.heading
  })

  const messageFontSize = fitFontSize({
    text: content.message.toUpperCase(),
    width: innerWidth - 58,
    lines: 1,
    maxFontSize: 60,
    minFontSize: 36,
    charWidth: posterCharWidth.heading
  })

  return (
    <article
      aria-label={content.title || `Aviso de ${brand.name}`}
      className={cn(
        posterHeadingFont.variable,
        posterBodyFont.variable,
        'relative flex shrink-0 flex-col gap-7 overflow-hidden bg-(--poster-primary) font-(family-name:--font-poster-body) text-white'
      )}
      style={{
        ...palette,
        width: size.width,
        height: size.height,
        paddingInline: PADDING_X,
        paddingTop: layout.paddingTop,
        paddingBottom: layout.paddingBottom,
        backgroundImage: christmas
          ? 'radial-gradient(120% 70% at 50% 0%, var(--poster-primary-bright) 0%, var(--poster-primary) 55%, var(--poster-primary-deep) 100%)'
          : 'repeating-linear-gradient(118deg, rgb(255 255 255 / 0.055) 0 46px, transparent 46px 96px), radial-gradient(130% 78% at 50% -6%, var(--poster-primary-light) 0%, var(--poster-primary-bright) 38%, var(--poster-primary) 70%, var(--poster-primary-deep) 100%)'
      }}
    >
      {christmas ? (
        <ChristmasDecorations width={size.width} height={size.height} />
      ) : (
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
      )}

      <header className="relative mx-auto flex w-105 flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-white/25 bg-(--poster-primary-deep)/60 px-4 pt-4 pb-3.5 shadow-[0_8px_24px_var(--poster-shadow)]">
        {brand.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads, so the PNG could be captured before the logo arrives
          <img
            src={brand.logo}
            alt={brand.name}
            className="block h-auto max-h-[130px] w-65 object-contain"
          />
        ) : (
          <p className="text-center font-(family-name:--font-poster-heading) text-[48px] leading-none text-white uppercase">
            {brand.name}
          </p>
        )}
        {brand.slogan && (
          <p className="text-center font-(family-name:--font-poster-heading) text-[26px] leading-none tracking-wide text-white uppercase">
            {brand.slogan}
          </p>
        )}
      </header>

      {content.title && (
        <h2
          className="relative text-center font-(family-name:--font-poster-heading) tracking-wide text-balance text-yellow-400 uppercase [text-shadow:0_5px_0_var(--poster-shadow)]"
          style={{ fontSize: titleFontSize, lineHeight: 1 }}
        >
          {content.title}
        </h2>
      )}

      <DayList
        days={content.days}
        height={bodyHeight}
        maxRowHeight={layout.maxRowHeight}
        oneColumnMax={layout.oneColumnMax}
      />

      {(content.message || brand.instagram) && (
        <footer className="relative flex flex-col items-center gap-4">
          {content.message && (
            <p
              className="w-full rounded-[26px] border-[5px] border-white bg-linear-to-b from-(--poster-accent) to-(--poster-accent-dark) px-6 py-3 text-center font-(family-name:--font-poster-heading) tracking-wide text-yellow-400 uppercase shadow-[0_8px_0_var(--poster-shadow)] [text-shadow:0_3px_0_var(--poster-accent-shadow)]"
              style={{ fontSize: messageFontSize, lineHeight: 1.15 }}
            >
              {content.message}
            </p>
          )}
          {brand.instagram && (
            <p className="flex items-center gap-2.5 rounded-full bg-white py-2 pr-5 pl-3 font-(family-name:--font-poster-heading) text-[32px] text-(--poster-primary) shadow-[0_6px_0_var(--poster-shadow)]">
              <InstagramMark />
              {brand.instagram}
            </p>
          )}
        </footer>
      )}
    </article>
  )
}
