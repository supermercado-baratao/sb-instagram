'use client'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'

import { SignFontFaces } from '@/app/components/blocks/sign/font-faces'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/app/components/ui/shadcn/alert-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { useUserProfiles } from '@/app/hooks/use-user-profiles'
import type { StoreFont } from '@/models/font/font'
import type { UserProfile } from '@/models/profile/profile'
import { getFontLabel } from '@/models/sign/profile'
import type { VoiceSettings } from '@/models/voice/voice'

import { ProfileDialog } from './profile-dialog'

const NO_PROFILE = 'nenhum'

const STORAGE_ERROR =
  'Não foi possível guardar o perfil neste navegador. Confira se ele permite guardar dados do site.'

// Stays until closed, like every error toast
const fail = () => toast.error(STORAGE_ERROR, { duration: Infinity })

const describeProfile = (
  { textFontId, numberFontId, voice }: UserProfile,
  fonts: StoreFont[]
) =>
  [
    `Texto: fonte ${getFontLabel(fonts, textFontId)}`,
    `Números: fonte ${getFontLabel(fonts, numberFontId)}`,
    `Voz: ${voice?.name ?? 'padrão da loja'}`
  ].join(' · ')

type ProfilePanelProps = {
  fonts: StoreFont[]
  voiceSettings: VoiceSettings
}

// Each person's preferences, kept in this browser (#73, #172)
export const ProfilePanel = ({ fonts, voiceSettings }: ProfilePanelProps) => {
  const id = useId()
  const profiles = useUserProfiles()
  const [dialog, setDialog] = useState<'form' | 'delete'>()
  // Remounts the form each time it opens, so it starts from the profile it edits
  const [opening, setOpening] = useState(0)
  // Kept while its dialog closes, since the profile is gone once deleted
  const [target, setTarget] = useState<UserProfile>()
  const createButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement>(null)

  const openDialog = (
    name: 'form' | 'delete',
    trigger: HTMLElement,
    profile?: UserProfile
  ) => {
    opener.current = trigger
    setOpening((count) => count + 1)
    setTarget(profile)
    setDialog(name)
  }

  const options = [
    ...profiles.profiles.map((profile) => ({
      value: profile.id,
      name: profile.name,
      description: describeProfile(profile, fonts),
      profile
    })),
    {
      value: NO_PROFILE,
      name: 'Sem perfil',
      description: 'Fontes padrão nas placas e a voz padrão da loja.',
      profile: undefined
    }
  ]

  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <SignFontFaces fonts={fonts} />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex max-w-xl flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
          <p className="text-muted-foreground">
            Suas preferências: as fontes das placas que você adiciona e a voz
            das locuções que você gera. Os perfis ficam só neste navegador e não
            entram no backup.
          </p>
        </div>
        <Button
          ref={createButton}
          onClick={(event) => openDialog('form', event.currentTarget)}
        >
          <Plus data-icon="inline-start" aria-hidden />
          Novo perfil
        </Button>
      </header>

      <section aria-labelledby={`${id}-list`} className="flex flex-col gap-2">
        <h2 id={`${id}-list`} className="text-lg font-semibold">
          Perfil em uso neste navegador
        </h2>
        {/* Native radios, since Base UI's RadioGroup takes the arrow keys of every control inside it,
            so one pressed on a row's buttons would change the profile */}
        <div
          role="radiogroup"
          aria-labelledby={`${id}-list`}
          className="divide-y divide-border"
        >
          {options.map(({ value, name, description, profile }) => (
            <div key={value} className="flex items-center gap-3 py-4">
              <input
                type="radio"
                name={`${id}-profile`}
                id={`${id}-${value}`}
                value={value}
                checked={(profiles.currentId ?? NO_PROFILE) === value}
                aria-describedby={`${id}-${value}-description`}
                className="size-4 shrink-0 rounded-full accent-primary outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground"
                onChange={() => {
                  if (!profiles.select(profile?.id ?? null)) fail()
                }}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <label
                  htmlFor={`${id}-${value}`}
                  className="font-medium wrap-anywhere"
                >
                  {name}
                </label>
                <p
                  id={`${id}-${value}-description`}
                  className="text-sm text-muted-foreground"
                >
                  {description}
                </p>
              </div>
              {profile && (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar o perfil ${name}`}
                    onClick={(event) =>
                      openDialog('form', event.currentTarget, profile)
                    }
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Excluir o perfil ${name}`}
                    onClick={(event) =>
                      openDialog('delete', event.currentTarget, profile)
                    }
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <ProfileDialog
        key={opening}
        open={dialog === 'form'}
        onOpenChange={(open) => {
          if (!open) setDialog(undefined)
        }}
        profile={target}
        otherNames={profiles.profiles
          .filter((profile) => profile.id !== target?.id)
          .map(({ name }) => name)}
        fonts={fonts}
        voiceSettings={voiceSettings}
        finalFocus={opener}
        onSave={(profile) => {
          const saved = target
            ? profiles.update({ ...profile, id: target.id })
            : profiles.create(profile)
          if (!saved) {
            fail()
            return
          }
          setDialog(undefined)
          toast.success(
            target
              ? `Perfil ${profile.name} salvo.`
              : `Perfil ${profile.name} criado e em uso neste navegador.`
          )
        }}
      />

      <AlertDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => {
          if (!open) setDialog(undefined)
        }}
      >
        <AlertDialogContent
          // The row that opened it is gone once deleted
          finalFocus={() =>
            opener.current?.isConnected ? opener.current : createButton.current
          }
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir o perfil {target?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O perfil sai deste navegador. As placas que já estão na lista
              continuam com o nome e as fontes dele, e os áudios já gerados não
              mudam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!target) return
                if (!profiles.remove(target.id)) {
                  fail()
                  return
                }
                setDialog(undefined)
                toast.success(`Perfil ${target.name} excluído.`)
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
