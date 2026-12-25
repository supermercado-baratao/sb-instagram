import { cn } from 'cn'

import {
  posterBodyFont,
  posterCharWidth,
  posterHeadingFont
} from '@/app/components/blocks/art/fonts'
import { InstagramMark } from '@/app/components/blocks/art/instagram-mark'
import { getPosterPalette } from '@/app/components/blocks/art/palette'
import { getNoticeTemplate, type NoticeContent } from '@/models/notice/notice'
import { fitFontSize } from '@/models/poster/fit-font-size'
import {
  type Brand,
  getPosterFormatSize,
  type PosterTemplate,
  STORY_SAFE_MARGINS
} from '@/models/poster/poster'

import { DayList } from './_components/day-list'
import { GreetingBody } from './_components/greeting-body'
import {
  getThemeBackground,
  ThemeDecorations
} from './_components/theme-decorations'

type NoticePosterProps = {
  brand: Brand
  template: PosterTemplate
  content: NoticeContent
}

const PADDING_X = 48
// What the header, title and footer take, estimated with a two-line title, a message and the
// Instagram handle
const CONTENT_HEIGHT = 720

const formatLayouts = {
  feed: {
    paddingTop: 64,
    paddingBottom: 40,
    maxRowHeight: 200,
    oneColumnMax: 3
  },
  story: {
    paddingTop: STORY_SAFE_MARGINS.top,
    paddingBottom: STORY_SAFE_MARGINS.bottom,
    maxRowHeight: 250,
    oneColumnMax: 4
  }
}

export const NoticePoster = ({
  brand,
  template,
  content
}: NoticePosterProps) => {
  const isGreeting = content.kind === 'greeting'
  const size = getPosterFormatSize(content.format)
  const palette = getPosterPalette(getNoticeTemplate(content.theme, template))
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
      aria-label={
        (isGreeting ? content.greeting.title : content.title) ||
        `Aviso de ${brand.name}`
      }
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
        backgroundImage: getThemeBackground(content.theme)
      }}
    >
      <ThemeDecorations
        theme={content.theme}
        greeting={isGreeting}
        width={size.width}
        height={size.height}
      />

      {isGreeting ? (
        <GreetingBody brand={brand} content={content} width={innerWidth} />
      ) : (
        <>
          <header className="relative mx-auto flex w-105 flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-white/25 bg-(--poster-primary-deep)/60 px-4 pt-4 pb-3.5 shadow-[0_8px_24px_var(--poster-shadow)]">
            {brand.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads, so the PNG could be captured before the logo arrives
              <img
                src={brand.logo}
                alt={brand.name}
                className="block h-auto max-h-[130px] w-65 object-contain"
              />
            ) : (
              <p className="text-center font-(family-name:--font-poster-heading) text-[48px] leading-none text-(--poster-notice-brand-text) uppercase">
                {brand.name}
              </p>
            )}
            {brand.slogan && (
              <p className="text-center font-(family-name:--font-poster-heading) text-[26px] leading-none tracking-wide text-(--poster-notice-brand-text) uppercase">
                {brand.slogan}
              </p>
            )}
          </header>

          {content.title && (
            <h2
              className="relative text-center font-(family-name:--font-poster-heading) tracking-wide text-balance text-(--poster-highlight-title) uppercase [text-shadow:0_5px_0_var(--poster-shadow)]"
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
                  className="w-full rounded-[26px] border-[5px] border-white bg-linear-to-b from-(--poster-accent) to-(--poster-accent-dark) px-6 py-3 text-center font-(family-name:--font-poster-heading) tracking-wide text-(--poster-highlight-title) uppercase shadow-[0_8px_0_var(--poster-shadow)] [text-shadow:0_3px_0_var(--poster-accent-shadow)]"
                  style={{ fontSize: messageFontSize, lineHeight: 1.15 }}
                >
                  {content.message}
                </p>
              )}
              {brand.instagram && (
                <p className="flex items-center gap-2.5 rounded-full bg-(--poster-brand-box) py-2 pr-5 pl-3 font-(family-name:--font-poster-heading) text-[32px] text-(--poster-brand-text) shadow-[0_6px_0_var(--poster-shadow)]">
                  <InstagramMark />
                  {brand.instagram}
                </p>
              )}
            </footer>
          )}
        </>
      )}
    </article>
  )
}
