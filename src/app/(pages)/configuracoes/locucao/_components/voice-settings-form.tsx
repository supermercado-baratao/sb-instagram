'use client'

import { PlugZap, Save } from 'lucide-react'
import { type FormEvent, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'

import { VoiceFields } from '@/app/components/blocks/voice/voice-fields'
import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import { useVoiceOptions } from '@/app/hooks/use-voice-options'
import type { VoiceSettings } from '@/models/voice/voice'

import { saveVoiceSettingsAction } from './actions'

const KEY_ID = 'voice-key'

export const VoiceSettingsForm = ({
  initialSettings
}: {
  initialSettings: VoiceSettings
}) => {
  const [saved, setSaved] = useState(initialSettings)
  const [voice, setVoice] = useState(initialSettings.voice)
  const [modelId, setModelId] = useState(initialSettings.modelId)
  // The saved key never comes back, so the field only holds a new one
  const [apiKey, setApiKey] = useState('')
  const [removeApiKey, setRemoveApiKey] = useState(false)
  const [saving, startSave] = useTransition()
  const [testing, startTest] = useTransition()
  const options = useVoiceOptions(saved.hasApiKey)
  const voiceSelect = useRef<HTMLButtonElement>(null)
  const busy = saving || testing
  const dirty =
    voice?.id !== saved.voice?.id ||
    modelId !== saved.modelId ||
    apiKey.trim() !== '' ||
    removeApiKey

  useUnsavedChangesWarning(dirty)

  const testConnection = () =>
    startTest(async () => {
      const result = await options.load({ apiKey, removeApiKey })
      toast.dismiss()
      // A failure shows beside the fields, with a way to try again
      if (result.status === 'ready') {
        toast.success('A ElevenLabs aceitou a chave.')
      }
    })

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    startSave(async () => {
      const result = await saveVoiceSettingsAction({
        apiKey,
        removeApiKey,
        voice,
        modelId
      })
      toast.dismiss()
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setSaved(result.settings)
      // Another key is another account, with its own voices
      if (removeApiKey || apiKey.trim() !== '') options.reset()
      setApiKey('')
      setRemoveApiKey(false)
      toast.success('Configurações da locução salvas.')
    })
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Locução</h1>
        <p className="text-muted-foreground">
          Com uma chave da ElevenLabs, o Histórico gera os áudios da locução de
          cada oferta. O texto do roteiro é enviado à ElevenLabs só quando
          alguém gera um áudio. Sem chave, nada é enviado.
        </p>
      </header>

      <form noValidate onSubmit={save} className="flex flex-col gap-8">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={KEY_ID}>Chave da API da ElevenLabs</FieldLabel>
            <Input
              id={KEY_ID}
              type="password"
              // Browsers ignore "off" on a password field and would fill a saved login in
              autoComplete="new-password"
              spellCheck={false}
              disabled={removeApiKey}
              value={apiKey}
              aria-describedby={`${KEY_ID}-description`}
              onChange={(event) => setApiKey(event.target.value)}
            />
            <FieldDescription id={`${KEY_ID}-description`}>
              {saved.hasApiKey
                ? 'Há uma chave salva, que não aparece aqui. Deixe em branco para mantê-la.'
                : 'Crie a chave no site da ElevenLabs, com um limite de créditos: quem abre o app na rede da loja pode gerar áudios.'}
            </FieldDescription>
          </Field>
          {saved.hasApiKey && (
            <Field orientation="horizontal">
              <Checkbox
                id="voice-remove-key"
                checked={removeApiKey}
                onCheckedChange={(checked) => {
                  setRemoveApiKey(checked)
                  // Otherwise a key typed and hidden by the disabled field would still count
                  setApiKey('')
                }}
              />
              <FieldLabel htmlFor="voice-remove-key">
                Remover a chave salva
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>

        <section
          aria-labelledby="voice-default"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 id="voice-default" className="text-lg font-semibold">
              Voz padrão da loja
            </h2>
            <p className="text-sm text-muted-foreground">
              Vale para quem não escolheu outra no próprio perfil.
              {options.state.status === 'idle' &&
                ' Digite a chave e clique em Testar conexão para ver as vozes da conta.'}
            </p>
          </div>
          <VoiceFields
            value={{ voice, modelId }}
            state={options.state}
            disabled={busy}
            onChange={(next) => {
              setVoice(next.voice)
              if (next.modelId) setModelId(next.modelId)
            }}
            voiceRef={voiceSelect}
            onRetry={() => void options.load({ apiKey, removeApiKey })}
          />
        </section>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            focusableWhenDisabled
            onClick={testConnection}
          >
            {testing ? (
              <Spinner data-icon="inline-start" aria-hidden />
            ) : (
              <PlugZap data-icon="inline-start" aria-hidden />
            )}
            {testing ? 'Testando…' : 'Testar conexão'}
          </Button>
          <Button type="submit" disabled={busy} focusableWhenDisabled>
            {saving ? (
              <Spinner data-icon="inline-start" aria-hidden />
            ) : (
              <Save data-icon="inline-start" aria-hidden />
            )}
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
    </div>
  )
}
