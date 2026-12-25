import { Fragment } from 'react'

import { posterCharWidth } from '@/app/components/blocks/art/fonts'
import { InstagramMark } from '@/app/components/blocks/art/instagram-mark'
import { getGreetingParagraphs } from '@/models/notice/greeting-text'
import type { NoticeContent } from '@/models/notice/notice'
import { fitFontSize } from '@/models/poster/fit-font-size'
import type { Brand } from '@/models/poster/poster'

type GreetingBodyProps = {
  brand: Brand
  content: NoticeContent
  width: number
}

const TEXT_MARGIN = 42
// A highlight this short, such as the store name, never breaks into two lines
const UNBROKEN_MAX_LENGTH = 24
// Below this a title in one line looks smaller than one in two
const ONE_LINE_TITLE_MIN = 120

const messageLines = { feed: 7, story: 8.5 }

const getTitleFontSize = (title: string, width: number) => {
  const options = {
    text: title,
    width,
    minFontSize: 72,
    charWidth: posterCharWidth.heading * 0.94
  }
  const oneLine = fitFontSize({ ...options, lines: 1, maxFontSize: 190 })
  return oneLine >= ONE_LINE_TITLE_MIN
    ? oneLine
    : fitFontSize({ ...options, lines: 1.7, maxFontSize: 124 })
}

export const GreetingBody = ({ brand, content, width }: GreetingBodyProps) => {
  const { title, message, signature } = content.greeting
  const paragraphs = getGreetingParagraphs(message)
  const textWidth = width - TEXT_MARGIN * 2
  const messageFontSize = fitFontSize({
    text: message,
    width: textWidth,
    lines: messageLines[content.format] - (paragraphs.length - 1),
    maxFontSize: 76,
    minFontSize: 38,
    charWidth: posterCharWidth.body * 0.92
  })

  return (
    <>
      <header className="relative flex justify-center">
        {brand.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads, so the PNG could be captured before the logo arrives
          <img
            src={brand.logo}
            alt={brand.name}
            className="block h-auto max-h-45 w-68 object-contain"
          />
        ) : (
          <p className="text-center font-(family-name:--font-poster-heading) text-[64px] leading-none text-(--poster-notice-brand-text) uppercase">
            {brand.name}
          </p>
        )}
      </header>

      {title && (
        <h2
          className="relative text-center font-(family-name:--font-poster-heading) text-balance text-(--poster-highlight-title) uppercase [text-shadow:0_8px_0_var(--poster-shadow)]"
          style={{ fontSize: getTitleFontSize(title, width), lineHeight: 1.16 }}
        >
          {title}
        </h2>
      )}

      <div className="relative flex flex-1 flex-col items-center justify-center gap-10">
        {(paragraphs.length > 0 || signature) && (
          <div
            className="flex flex-col items-center gap-8 text-center"
            style={{ width: textWidth }}
          >
            {paragraphs.map((parts, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <div
                    aria-hidden
                    className="h-1.5 w-45 rounded-full bg-(--poster-highlight-title)"
                  />
                )}
                <p
                  className="font-bold text-balance wrap-anywhere whitespace-pre-line text-(--poster-notice-brand-text) [text-shadow:0_3px_0_var(--poster-shadow)]"
                  style={{ fontSize: messageFontSize, lineHeight: 1.22 }}
                >
                  {parts.map(({ text, highlighted }, partIndex) =>
                    highlighted ? (
                      <strong
                        key={partIndex}
                        className="text-(--poster-highlight-title)"
                        style={{
                          whiteSpace:
                            text.length <= UNBROKEN_MAX_LENGTH
                              ? 'nowrap'
                              : undefined
                        }}
                      >
                        {text}
                      </strong>
                    ) : (
                      text
                    )
                  )}
                </p>
              </Fragment>
            ))}
            {signature && (
              <p
                className="font-(family-name:--font-poster-heading) leading-tight wrap-anywhere text-(--poster-highlight-title) [text-shadow:0_3px_0_var(--poster-shadow)]"
                style={{
                  fontSize: fitFontSize({
                    text: signature,
                    width: textWidth,
                    lines: 1,
                    maxFontSize: 44,
                    minFontSize: 24,
                    charWidth: posterCharWidth.heading * 1.1
                  })
                }}
              >
                {signature}
              </p>
            )}
          </div>
        )}
        {brand.instagram && (
          <p className="flex items-center gap-2.5 rounded-full bg-(--poster-brand-box) py-2 pr-5 pl-3 font-(family-name:--font-poster-heading) text-[32px] text-(--poster-brand-text) shadow-[0_6px_0_var(--poster-shadow)]">
            <InstagramMark />
            {brand.instagram}
          </p>
        )}
      </div>
    </>
  )
}
