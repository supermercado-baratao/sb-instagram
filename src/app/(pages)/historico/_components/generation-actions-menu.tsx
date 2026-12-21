'use client'

import {
  ChevronDown,
  CopyPlus,
  Download,
  FileArchive,
  FileBraces,
  ListOrdered,
  Megaphone,
  Printer,
  Trash2
} from 'lucide-react'
import { useRef, useState } from 'react'

import { DropdownMenuLinkItem } from '@/app/components/ui/custom/dropdown-menu-link-item'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import {
  GENERATIONS_PATH,
  getGenerationHref,
  getGenerationPagesArchiveHref,
  getVoiceCommercialHref
} from '@/app/helpers/generation'
import type { Generation } from '@/models/generation/generation'
import { getVoiceCommercialDownloadName } from '@/models/generation/voice-audio'
import {
  getRadioListMarkdown,
  getRadioScriptWarning
} from '@/models/radio-ad/radio-script'
import type { VoiceSettings } from '@/models/voice/voice'

import { CopyPagesDialog } from './copy-pages-dialog'
import { DeleteGenerationDialog } from './delete-generation-dialog'
import { RadioTextDialog } from './radio-text-dialog'
import { ScriptDialog } from './script-dialog'

type GenerationDialog = 'copy' | 'script' | 'list' | 'delete'

export const GenerationActionsMenu = ({
  generation,
  voiceSettings,
  hasTracks,
  openVoice
}: {
  generation: Generation
  voiceSettings: VoiceSettings
  hasTracks: boolean
  // Comes from the shortcut of the Locução page (#182)
  openVoice: boolean
}) => {
  const [dialog, setDialog] = useState<GenerationDialog | undefined>(
    openVoice ? 'script' : undefined
  )
  const trigger = useRef<HTMLButtonElement>(null)

  const changeDialog = (name: GenerationDialog) => (open: boolean) =>
    setDialog(open ? name : undefined)

  const { radioScript } = generation
  const radioWarning = radioScript
    ? getRadioScriptWarning(radioScript)
    : undefined

  const changeScriptDialog = (open: boolean) => {
    // Otherwise a reload would open the dialog of the shortcut again
    if (!open && openVoice) history.replaceState(null, '', GENERATIONS_PATH)
    changeDialog('script')(open)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label={`Ações da oferta ${generation.number}`}
            />
          }
        >
          Ações
          <ChevronDown data-icon="inline-end" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-auto"
          // Unmounting after its exit animation, the menu would take the focus from the open dialog
          finalFocus={() => !dialog}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Artes</DropdownMenuLabel>
            <DropdownMenuLinkItem
              href={getGenerationPagesArchiveHref(generation, 'feed')}
              download
            >
              <Download aria-hidden />
              Baixar artes (feed)
            </DropdownMenuLinkItem>
            {generation.hasStories && (
              <DropdownMenuLinkItem
                href={getGenerationPagesArchiveHref(generation, 'story')}
                download
              >
                <Download aria-hidden />
                Baixar artes (Stories)
              </DropdownMenuLinkItem>
            )}
            <DropdownMenuLinkItem
              href={getGenerationHref(generation, 'paginas.pdf')}
              target="_blank"
              rel="noopener"
            >
              <Printer aria-hidden />
              Imprimir artes
              <span className="sr-only"> (abre em nova aba)</span>
            </DropdownMenuLinkItem>
            <DropdownMenuItem onClick={() => setDialog('copy')}>
              <CopyPlus aria-hidden />
              Copiar para a oferta atual…
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {radioScript && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>Locução</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setDialog('script')}>
                  <Megaphone aria-hidden />
                  Roteiro da locução…
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDialog('list')}>
                  <ListOrdered aria-hidden />
                  Lista de produtos…
                </DropdownMenuItem>
                {generation.voiceCommercial && (
                  <DropdownMenuLinkItem
                    href={getVoiceCommercialHref(
                      generation,
                      generation.voiceCommercial
                    )}
                    download={getVoiceCommercialDownloadName(generation.number)}
                  >
                    <Download aria-hidden />
                    Baixar comercial (MP3)
                  </DropdownMenuLinkItem>
                )}
              </DropdownMenuGroup>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Arquivos</DropdownMenuLabel>
            <DropdownMenuLinkItem
              href={getGenerationHref(generation, 'ofertas.json')}
              download
            >
              <FileBraces aria-hidden />
              Baixar dados (JSON)
            </DropdownMenuLinkItem>
            <DropdownMenuLinkItem
              href={getGenerationHref(generation, 'geracao.zip')}
              download
            >
              <FileArchive aria-hidden />
              Baixar tudo (ZIP)
            </DropdownMenuLinkItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDialog('delete')}
          >
            <Trash2 aria-hidden />
            Excluir…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CopyPagesDialog
        generation={generation}
        open={dialog === 'copy'}
        onOpenChange={changeDialog('copy')}
        finalFocus={trigger}
      />
      {radioScript && (
        <>
          <ScriptDialog
            generation={generation}
            voiceSettings={voiceSettings}
            hasTracks={hasTracks}
            open={dialog === 'script'}
            onOpenChange={changeScriptDialog}
            finalFocus={trigger}
          />
          <RadioTextDialog
            title="Lista de produtos"
            description="Os produtos da locução, numerados em sequência, com o texto da locução e o preço."
            copiedMessage="Lista de produtos copiada."
            generationNumber={generation.number}
            text={getRadioListMarkdown(radioScript)}
            warning={radioWarning}
            href={getGenerationHref(generation, 'lista.md')}
            open={dialog === 'list'}
            onOpenChange={changeDialog('list')}
            finalFocus={trigger}
          />
        </>
      )}
      <DeleteGenerationDialog
        generation={generation}
        open={dialog === 'delete'}
        onOpenChange={changeDialog('delete')}
        finalFocus={trigger}
      />
    </>
  )
}
