import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/app/components/ui/shadcn/card'
import { getGenerationPageHref } from '@/app/helpers/generation'
import type { Generation } from '@/models/generation/generation'
import { formatValidUntil } from '@/models/offer/offer'
import type { VoiceSettings } from '@/models/voice/voice'

import { GeneratedAt } from './generated-at'
import { GenerationActionsMenu } from './generation-actions-menu'

const describePages = (pageCount: number) =>
  pageCount === 1 ? '1 arte' : `${pageCount} artes`

type GenerationCardProps = {
  generation: Generation
  voiceSettings: VoiceSettings
  hasTracks: boolean
  openVoice: boolean
}

const GenerationCard = ({
  generation,
  voiceSettings,
  hasTracks,
  openVoice
}: GenerationCardProps) => {
  const validUntil = formatValidUntil(generation.validUntil)
  const pageNumbers = Array.from(
    { length: generation.pageCount },
    (_, index) => index + 1
  )
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>
            Oferta {generation.number}
            {validUntil && ` · válida até ${validUntil}`}
          </h2>
        </CardTitle>
        <CardDescription>
          {describePages(generation.pageCount)}
          <GeneratedAt date={generation.createdAt} />
        </CardDescription>
        <CardAction>
          <GenerationActionsMenu
            generation={generation}
            voiceSettings={voiceSettings}
            hasTracks={hasTracks}
            openVoice={openVoice}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        {/* The padding keeps the focus ring inside the scroll box, which would clip it */}
        <ul className="-m-1 flex gap-2 overflow-x-auto p-1">
          {pageNumbers.map((pageNumber) => (
            <li key={pageNumber} className="shrink-0">
              <a
                href={getGenerationPageHref(generation, pageNumber)}
                target="_blank"
                rel="noopener"
                className="block rounded-md outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route, already at its final size, so next/image's optimizer adds nothing */}
                <img
                  src={getGenerationPageHref(generation, pageNumber)}
                  alt={`Arte ${pageNumber} da oferta ${generation.number} (abre em nova aba)`}
                  loading="lazy"
                  width={96}
                  height={120}
                  className="aspect-4/5 w-24 rounded-md border border-border object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export const GenerationList = ({
  generations,
  voiceSettings,
  hasTracks,
  voiceGenerationId
}: {
  generations: Generation[]
  voiceSettings: VoiceSettings
  hasTracks: boolean
  // The one whose audio dialog starts open
  voiceGenerationId: number | undefined
}) =>
  generations.length === 0 ? (
    <p className="text-sm text-muted-foreground">
      Nenhuma oferta gerada ainda. Salve a oferta e clique em Gerar oferta, ou
      importe uma oferta baixada em outra instalação.
    </p>
  ) : (
    <ol className="flex flex-col gap-4">
      {generations.map((generation) => (
        <li key={generation.id}>
          <GenerationCard
            generation={generation}
            voiceSettings={voiceSettings}
            hasTracks={hasTracks}
            openVoice={generation.id === voiceGenerationId}
          />
        </li>
      ))}
    </ol>
  )
