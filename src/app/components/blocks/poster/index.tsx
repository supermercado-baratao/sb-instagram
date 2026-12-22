import { cn } from 'cn'

import {
  posterBodyFont,
  posterCharWidth,
  posterHeadingFont
} from '@/app/components/blocks/art/fonts'
import { InstagramMark } from '@/app/components/blocks/art/instagram-mark'
import { getPosterPalette } from '@/app/components/blocks/art/palette'
import { POSTER_SIZE } from '@/constants/poster'
import { fitFontSize } from '@/models/poster/fit-font-size'
import {
  type Brand,
  DEFAULT_POSTER_FORMAT,
  getOfferTemplate,
  getPosterFormatSize,
  getPosterLayout,
  getPosterPadding,
  getVisibleProducts,
  type Offer,
  type OfferProduct,
  type PosterFormat,
  type PosterLayout,
  type PosterTemplate,
  type PriceTagSize
} from '@/models/poster/poster'

import { BlackFridayDecorations } from './_components/black-friday-decorations'
import {
  ChristmasBackground,
  ChristmasGarland
} from './_components/christmas-decorations'
import { ProductCard } from './_components/product-card'
import santa from './_components/santa.png'

type PosterProps = {
  brand: Brand
  offer: Offer
  template: PosterTemplate
  layout: PosterLayout
  priceTagSize: PriceTagSize
  products: OfferProduct[]
  format?: PosterFormat
}

const POSTER_PADDING_X = 24
const GRID_GAP = 16

const STORE_BACKGROUND =
  'repeating-linear-gradient(118deg, rgb(255 255 255 / 0.055) 0 46px, transparent 46px 96px), radial-gradient(130% 78% at 50% -6%, var(--poster-primary-light) 0%, var(--poster-primary-bright) 38%, var(--poster-primary) 70%, var(--poster-primary-deep) 100%)'

const BLACK_FRIDAY_BACKGROUND =
  'radial-gradient(70% 40% at 0% 100%, var(--poster-accent-glow) 0%, transparent 70%), radial-gradient(60% 35% at 100% 0%, var(--poster-accent-glow) 0%, transparent 70%), linear-gradient(180deg, var(--poster-primary-bright) 0%, var(--poster-primary) 45%, var(--poster-primary-deep) 100%)'

const CHRISTMAS_BACKGROUND =
  'radial-gradient(120% 70% at 50% 0%, var(--poster-primary-bright) 0%, var(--poster-primary) 55%, var(--poster-primary-deep) 100%)'

const backgrounds: Record<Offer['theme'], string> = {
  store: STORE_BACKGROUND,
  'black-friday': BLACK_FRIDAY_BACKGROUND,
  christmas: CHRISTMAS_BACKGROUND
}

const SANTA_WIDTH = 230
// The header's own classes, which the text fitting needs as numbers
const LOGO_COLUMN_WIDTH = 352
const HEADER_GAP = 18
const HIGHLIGHT_BORDER = 5
const HIGHLIGHT_PADDING_LEFT = 22
const SANTA_PADDING_RIGHT = SANTA_WIDTH - 10
// Every format is as wide as the feed, so the frame takes the same width in both
const HIGHLIGHT_TEXT_WIDTH =
  POSTER_SIZE.width -
  POSTER_PADDING_X * 2 -
  LOGO_COLUMN_WIDTH -
  HEADER_GAP -
  HIGHLIGHT_BORDER * 2 -
  HIGHLIGHT_PADDING_LEFT -
  SANTA_PADDING_RIGHT

const HIGHLIGHT_FONT_SIZES = {
  title: { max: 56, min: 40 },
  message: { max: 42, min: 30 }
}

const fitHighlightText = (
  text: string,
  { max, min }: { max: number; min: number }
) =>
  fitFontSize({
    text: text.toUpperCase(),
    // Lines break between words, so they never fill the whole width
    width: HIGHLIGHT_TEXT_WIDTH * 0.85,
    lines: 2,
    maxFontSize: max,
    minFontSize: min,
    charWidth: posterCharWidth.heading
  })

// Santa takes part of the highlight frame, so its texts shrink instead of losing their end. The
// other themes keep their sizes, so an art made before #165 never changes
const getHighlightFontSizes = (offer: Offer) => {
  if (offer.theme !== 'christmas') {
    return {
      title: HIGHLIGHT_FONT_SIZES.title.max,
      message: HIGHLIGHT_FONT_SIZES.message.max
    }
  }
  return {
    title: fitHighlightText(offer.highlightTitle, HIGHLIGHT_FONT_SIZES.title),
    message: fitHighlightText(
      offer.highlightMessage,
      HIGHLIGHT_FONT_SIZES.message
    )
  }
}

export const Poster = ({
  brand,
  offer,
  template,
  layout,
  priceTagSize,
  products,
  format = DEFAULT_POSTER_FORMAT
}: PosterProps) => {
  const size = getPosterFormatSize(format)
  const padding = getPosterPadding(format)
  const layoutConfig = getPosterLayout(layout)
  const highlightFontSizes = getHighlightFontSizes(offer)
  const columnWidth =
    (size.width -
      POSTER_PADDING_X * 2 -
      GRID_GAP * (layoutConfig.columns - 1)) /
    layoutConfig.columns

  return (
    <article
      aria-label={`Ofertas de ${brand.name}`}
      className={cn(
        posterHeadingFont.variable,
        posterBodyFont.variable,
        'relative flex shrink-0 flex-col gap-[18px] overflow-hidden bg-(--poster-primary) font-(family-name:--font-poster-body) text-white'
      )}
      style={{
        ...getPosterPalette(getOfferTemplate(offer.theme, template)),
        width: size.width,
        height: size.height,
        paddingTop: padding.top,
        paddingBottom: padding.bottom,
        paddingInline: POSTER_PADDING_X,
        backgroundImage: backgrounds[offer.theme]
      }}
    >
      {offer.theme === 'black-friday' && (
        <BlackFridayDecorations
          width={size.width}
          height={size.height}
          paddingTop={padding.top}
          paddingBottom={padding.bottom}
        />
      )}
      {offer.theme === 'christmas' && (
        <ChristmasBackground
          width={size.width}
          height={size.height}
          paddingTop={padding.top}
          paddingBottom={padding.bottom}
        />
      )}
      {offer.theme === 'store' && (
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

      <header className="relative grid grid-cols-[352px_minmax(0,1fr)] gap-[18px]">
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-[26px] border-[5px] border-(--poster-accent) bg-linear-to-b from-(--poster-brand-box) to-(--poster-brand-box-tint) px-4 pt-3.5 pb-3 shadow-[0_8px_0_var(--poster-shadow)]">
          {brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads and rewrites the URL, so the PNG could be captured before the logo arrives
            <img
              src={brand.logo}
              alt={brand.name}
              className="block h-auto max-h-[150px] w-[230px] object-contain"
            />
          ) : (
            <p className="text-center font-(family-name:--font-poster-heading) text-[44px] leading-none text-(--poster-brand-text) uppercase">
              {brand.name}
            </p>
          )}
          {brand.slogan && (
            <p className="text-center font-(family-name:--font-poster-heading) text-[27px] leading-none tracking-wide text-(--poster-brand-text) uppercase">
              {brand.slogan}
            </p>
          )}
        </div>
        <div
          className="relative flex flex-col justify-center gap-3 rounded-[26px] border-[5px] border-white bg-linear-to-b from-(--poster-accent) to-(--poster-accent-dark) px-[22px] py-[18px] font-(family-name:--font-poster-heading) text-(--poster-highlight-text) uppercase shadow-[0_8px_0_var(--poster-shadow)]"
          style={
            offer.theme === 'christmas'
              ? { paddingRight: SANTA_PADDING_RIGHT }
              : undefined
          }
        >
          {offer.theme === 'christmas' && (
            // Cut at the bottom of the frame, so Santa seems to peek from behind it
            <div
              aria-hidden
              className="pointer-events-none absolute -top-6 right-0 bottom-0 overflow-hidden rounded-br-[21px]"
              style={{ width: SANTA_WIDTH }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- next/image lazy loads, so the PNG could be captured before Santa arrives */}
              <img
                src={santa.src}
                alt=""
                className="absolute top-0 left-0 block h-auto w-full"
              />
            </div>
          )}
          <h2
            className="line-clamp-2 tracking-wide text-(--poster-highlight-title) [text-shadow:0_3px_0_var(--poster-accent-shadow)]"
            style={{ fontSize: highlightFontSizes.title, lineHeight: 0.95 }}
          >
            {offer.highlightTitle}
          </h2>
          <p
            className="line-clamp-2"
            style={{ fontSize: highlightFontSizes.message, lineHeight: 1.2 }}
          >
            {offer.highlightMessage}
          </p>
        </div>
      </header>

      {offer.theme === 'christmas' && (
        <ChristmasGarland
          width={size.width}
          height={size.height}
          paddingTop={padding.top}
        />
      )}

      <ul
        className="relative grid min-h-0 flex-1 pb-1.5"
        style={{
          gap: GRID_GAP,
          gridTemplateColumns: `repeat(${layoutConfig.columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layoutConfig.rows}, minmax(0, 1fr))`
        }}
      >
        {getVisibleProducts({ layout, products }).map((product, index) => (
          <ProductCard
            // Slots are positional and an empty slot has no code yet
            key={index}
            product={product}
            layout={layoutConfig}
            priceTagSize={priceTagSize}
            width={columnWidth}
          />
        ))}
      </ul>

      <footer className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-[22px] border-4 border-white bg-linear-to-b from-(--poster-accent) to-(--poster-accent-dark) px-[18px] py-3 text-(--poster-highlight-text) shadow-[0_7px_0_var(--poster-shadow)]">
        <p className="text-[21px] font-medium" style={{ lineHeight: 1.15 }}>
          Ofertas válidas somente até{' '}
          <strong className="font-bold">{offer.validUntil}</strong> ou enquanto
          durarem os estoques. Produtos sujeitos a limites por cliente. Imagens
          meramente ilustrativas.
        </p>
        {brand.instagram && (
          <p className="flex items-center gap-2.5 rounded-full bg-(--poster-brand-box) py-2 pr-5 pl-3 font-(family-name:--font-poster-heading) text-[32px] text-(--poster-brand-text)">
            <InstagramMark />
            {brand.instagram}
          </p>
        )}
      </footer>
    </article>
  )
}
