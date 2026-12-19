'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Save } from 'lucide-react'
import { type FormEvent, type RefObject, useId, useRef, useState } from 'react'

import { VoiceFields } from '@/app/components/blocks/voice/voice-fields'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/app/components/ui/shadcn/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { useGuardedDialog } from '@/app/hooks/use-guarded-dialog'
import { useVoiceOptions } from '@/app/hooks/use-voice-options'
import { getFontFamily, type StoreFont } from '@/models/font/font'
import type { UserProfile, UserProfileDraft } from '@/models/profile/profile'
import { SIGN_PROFILE_NAME_MAX_LENGTH } from '@/models/sign/profile'
import type { VoiceSettings } from '@/models/voice/voice'

const DEFAULT_FONT = 'padrao'

type FontSelectProps = {
  label: string
  description: string
  value: string | null
  fonts: StoreFont[]
  onChange: (fontId: string | null) => void
}

// Each font is shown in itself, so the store picks by its look
const FontSelect = ({
  label,
  description,
  value,
  fonts,
  onChange
}: FontSelectProps) => {
  const id = useId()
  const items = [
    { value: DEFAULT_FONT, label: 'Padrão' },
    ...fonts.map((font) => ({ value: font.id, label: font.name }))
  ]
  // A font removed since reads as the default, which is what the sign gets
  const selected = fonts.some((font) => font.id === value)
    ? (value ?? DEFAULT_FONT)
    : DEFAULT_FONT

  return (
    <Select
      items={items}
      value={selected}
      onValueChange={(next) =>
        onChange(next === DEFAULT_FONT || next === null ? null : String(next))
      }
    >
      <Field>
        <SelectPrimitive.Label className="w-fit text-sm font-medium">
          {label}
        </SelectPrimitive.Label>
        <SelectTrigger
          className="w-full"
          aria-describedby={`${id}-description`}
        >
          <SelectValue />
        </SelectTrigger>
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      </Field>
      <SelectContent>
        {items.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            style={
              item.value === DEFAULT_FONT
                ? undefined
                : { fontFamily: `"${getFontFamily(item.value)}"` }
            }
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const EMPTY_PROFILE: UserProfileDraft = {
  name: '',
  textFontId: null,
  numberFontId: null,
  voice: null,
  modelId: null
}

type ProfileDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Left out to create one
  profile: UserProfile | undefined
  // The other profiles of this browser, whose names may not repeat
  otherNames: string[]
  fonts: StoreFont[]
  voiceSettings: VoiceSettings
  finalFocus: RefObject<HTMLElement | null>
  onSave: (profile: UserProfileDraft) => void
}

const getNameError = (name: string, otherNames: string[]) => {
  const trimmed = name.trim()
  if (!trimmed) return 'Digite o nome do perfil.'
  const lower = trimmed.toLocaleLowerCase('pt-BR')
  if (otherNames.some((other) => other.toLocaleLowerCase('pt-BR') === lower)) {
    return 'Já existe um perfil com esse nome neste navegador.'
  }
}

export const ProfileDialog = ({
  open,
  onOpenChange,
  profile,
  otherNames,
  fonts,
  voiceSettings,
  finalFocus,
  onSave
}: ProfileDialogProps) => {
  const id = useId()
  const initial = profile ?? EMPTY_PROFILE
  const [draft, setDraft] = useState<UserProfileDraft>(initial)
  const [nameError, setNameError] = useState<string>()
  const nameInput = useRef<HTMLInputElement>(null)
  const dirty =
    draft.name !== initial.name ||
    draft.textFontId !== initial.textFontId ||
    draft.numberFontId !== initial.numberFontId ||
    draft.voice?.id !== initial.voice?.id ||
    draft.modelId !== initial.modelId
  const voiceSelect = useRef<HTMLButtonElement>(null)
  const voiceOptions = useVoiceOptions(open && voiceSettings.hasApiKey)
  const guard = useGuardedDialog({ open, dirty, onOpenChange })

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const error = getNameError(draft.name, otherNames)
    setNameError(error)
    if (error) {
      nameInput.current?.focus()
      return
    }
    onSave({ ...draft, name: draft.name.trim() })
  }

  return (
    <Dialog open={open} onOpenChange={guard.onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        finalFocus={finalFocus}
      >
        <form noValidate onSubmit={save} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>
              {profile ? 'Editar perfil' : 'Novo perfil'}
            </DialogTitle>
            <DialogDescription>
              As próximas placas e locuções começam com estas preferências. As
              que já existem não mudam.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={nameError ? true : undefined}>
            <FieldLabel htmlFor={`${id}-name`}>Nome</FieldLabel>
            <Input
              ref={nameInput}
              id={`${id}-name`}
              value={draft.name}
              maxLength={SIGN_PROFILE_NAME_MAX_LENGTH}
              autoComplete="off"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? `${id}-name-error` : undefined}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value
                }))
              }
            />
            {nameError && (
              <FieldError id={`${id}-name-error`}>{nameError}</FieldError>
            )}
          </Field>
          <FontSelect
            label="Fonte do texto"
            description="Descrição, marca e faixa, na placa comum e na de promoção."
            value={draft.textFontId}
            fonts={fonts}
            onChange={(textFontId) =>
              setDraft((current) => ({ ...current, textFontId }))
            }
          />
          <FontSelect
            label="Fonte dos números"
            description="Preço e unidade."
            value={draft.numberFontId}
            fonts={fonts}
            onChange={(numberFontId) =>
              setDraft((current) => ({ ...current, numberFontId }))
            }
          />
          {fonts.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {/* Plain text: a link here would stack the leave guard's alert over this dialog */}
              Sem fontes enviadas, as placas usam as fontes padrão. Para usar
              outras, envie os arquivos em Configurações → Fontes.
            </p>
          )}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 font-medium">Voz da locução</legend>
            {voiceSettings.hasApiKey ? (
              <VoiceFields
                value={draft}
                state={voiceOptions.state}
                storeDefault={voiceSettings}
                onChange={({ voice, modelId }) =>
                  setDraft((current) => ({ ...current, voice, modelId }))
                }
                voiceRef={voiceSelect}
                onRetry={() => void voiceOptions.load()}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Para escolher a voz, salve antes a chave da ElevenLabs em
                Configurações → Locução.
              </p>
            )}
          </fieldset>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit">
              <Save data-icon="inline-start" aria-hidden />
              Salvar perfil
            </Button>
          </DialogFooter>
        </form>
        {guard.leaveDialog}
      </DialogContent>
    </Dialog>
  )
}
