'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { RotateCw } from 'lucide-react'
import { type RefObject, useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  Field,
  FieldDescription,
  FieldError
} from '@/app/components/ui/shadcn/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import type { VoiceOptionsState } from '@/app/hooks/use-voice-options'
import {
  DEFAULT_VOICE_MODEL_ID,
  type VoicePreference
} from '@/models/voice/voice'

// No id of the service has a space, so it never collides with one
const STORE_DEFAULT = 'padrao da loja'

type Option = { value: string; label: string }

type OptionSelectProps = {
  label: string
  placeholder: string
  value: string | null
  options: Option[]
  disabled: boolean
  description?: string
  error?: string
  ref?: RefObject<HTMLButtonElement | null>
  onChange: (value: string) => void
}

const OptionSelect = ({
  label,
  placeholder,
  value,
  options,
  disabled,
  description,
  error,
  ref,
  onChange
}: OptionSelectProps) => {
  const id = useId()
  const describedBy = [
    description && `${id}-description`,
    error && `${id}-error`
  ].filter(Boolean)

  return (
    <Select
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onChange(next)
      }}
    >
      <Field data-invalid={error ? true : undefined}>
        <SelectPrimitive.Label className="w-fit text-sm font-medium">
          {label}
        </SelectPrimitive.Label>
        <SelectTrigger
          ref={ref}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy.join(' ') || undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        {description && (
          <FieldDescription id={`${id}-description`}>
            {description}
          </FieldDescription>
        )}
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </Field>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// A saved choice stays in the list while the service hasn't answered, or after it left the account
const withCurrent = (options: Option[], current: Option | undefined) =>
  !current || options.some(({ value }) => value === current.value)
    ? options
    : [current, ...options]

type VoiceFieldsProps = {
  value: VoicePreference
  state: VoiceOptionsState
  // What an empty choice follows; without it, there is nothing to follow
  storeDefault?: VoicePreference
  disabled?: boolean
  voiceError?: string
  voiceRef: RefObject<HTMLButtonElement | null>
  onChange: (value: VoicePreference) => void
  onRetry: () => void
}

export const VoiceFields = ({
  value,
  state,
  storeDefault,
  disabled = false,
  voiceError,
  voiceRef,
  onChange,
  onRetry
}: VoiceFieldsProps) => {
  const { status } = state
  const [retried, setRetried] = useState(false)
  const focusWhenReady = useRef(false)

  // The button goes away once the voices arrive, so the focus moves on to them
  useEffect(() => {
    if (status !== 'ready' || !focusWhenReady.current) return
    focusWhenReady.current = false
    voiceRef.current?.focus()
  }, [status, voiceRef])

  const options = state.status === 'ready' ? state.options : undefined
  const { voice, modelId } = value
  const modelNames = new Map(options?.models.map(({ id, name }) => [id, name]))
  const getModelName = (id: string) => modelNames.get(id) ?? id

  const voiceOptions = withCurrent(
    options?.voices.map(({ id, name }) => ({ value: id, label: name })) ?? [],
    voice ? { value: voice.id, label: voice.name } : undefined
  )
  const modelOptions = withCurrent(
    options?.models.map(({ id, name }) => ({ value: id, label: name })) ?? [],
    modelId ? { value: modelId, label: getModelName(modelId) } : undefined
  )
  if (storeDefault) {
    voiceOptions.unshift({
      value: STORE_DEFAULT,
      label: `Padrão da loja (${storeDefault.voice?.name ?? 'nenhuma voz'})`
    })
    modelOptions.unshift({
      value: STORE_DEFAULT,
      label: `Padrão da loja (${getModelName(storeDefault.modelId ?? DEFAULT_VOICE_MODEL_ID)})`
    })
  }
  const empty = storeDefault ? STORE_DEFAULT : null
  const heardVoice = voice ?? storeDefault?.voice
  const previewUrl = options?.voices.find(
    ({ id }) => id === heardVoice?.id
  )?.previewUrl
  const maxCharacters = options?.models.find(
    ({ id }) => id === (modelId ?? storeDefault?.modelId)
  )?.maxCharacters

  return (
    <>
      <OptionSelect
        ref={voiceRef}
        label="Voz"
        placeholder="Escolha uma voz"
        value={voice?.id ?? empty}
        options={voiceOptions}
        disabled={disabled || voiceOptions.length === 0}
        error={voiceError}
        onChange={(id) => {
          if (id === STORE_DEFAULT) {
            onChange({ ...value, voice: null })
            return
          }
          const name = voiceOptions.find((option) => option.value === id)?.label
          onChange({ ...value, voice: { id, name: name ?? id } })
        }}
      />
      {previewUrl && (
        <audio
          key={previewUrl}
          controls
          preload="none"
          src={previewUrl}
          aria-label={`Amostra da voz ${heardVoice?.name}`}
          className="h-10 w-full"
        />
      )}
      <OptionSelect
        label="Modelo"
        placeholder="Escolha um modelo"
        value={modelId ?? empty}
        options={modelOptions}
        disabled={disabled || modelOptions.length === 0}
        description={
          maxCharacters
            ? `Aceita até ${maxCharacters.toLocaleString('pt-BR')} caracteres por áudio.`
            : undefined
        }
        onChange={(id) =>
          onChange({ ...value, modelId: id === STORE_DEFAULT ? null : id })
        }
      />
      {/* Always rendered, since a live region that comes in with its text may not be announced */}
      <div
        role="status"
        className={
          status === 'loading' || status === 'error'
            ? 'text-sm text-muted-foreground'
            : 'sr-only'
        }
      >
        {state.status === 'loading' && (
          <span className="flex items-center gap-2">
            <Spinner aria-hidden />
            Carregando as vozes e os modelos…
          </span>
        )}
        {state.status === 'error' && state.message}
      </div>
      {(status === 'error' || (retried && status === 'loading')) && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          disabled={disabled || status === 'loading'}
          focusableWhenDisabled
          onClick={() => {
            setRetried(true)
            focusWhenReady.current = true
            onRetry()
          }}
        >
          <RotateCw data-icon="inline-start" aria-hidden />
          Tentar de novo
        </Button>
      )}
    </>
  )
}
