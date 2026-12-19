'use client'

import { PlugZap, Save } from 'lucide-react'
import { type FormEvent, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'

import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import type { StoreSystemSettings } from '@/models/store-system/model'
import { storeSystemSettingsSchema } from '@/models/store-system/schema'

import { saveStoreSystemAction, testStoreSystemAction } from './actions'

type StoreSystemFormProps = {
  initialSettings: StoreSystemSettings
}

const URL_ID = 'store-system-url'
const URL_ERROR_ID = `${URL_ID}-error`

const getSavedMessage = ({ url, unused }: StoreSystemSettings) => {
  if (unused) return 'Salvo. A oferta não mostra mais o sistema da loja.'
  return url === '' ? 'Sistema da loja desligado.' : 'Sistema da loja salvo.'
}

export const StoreSystemForm = ({ initialSettings }: StoreSystemFormProps) => {
  const [saved, setSaved] = useState(initialSettings)
  const [url, setUrl] = useState(initialSettings.url)
  // The saved key never comes back, so the field only holds a new one
  const [apiKey, setApiKey] = useState('')
  const [removeApiKey, setRemoveApiKey] = useState(false)
  const [unused, setUnused] = useState(initialSettings.unused)
  const [urlError, setUrlError] = useState<string>()
  const [saving, startSave] = useTransition()
  const [testing, startTest] = useTransition()
  const urlInput = useRef<HTMLInputElement>(null)
  const dirty =
    unused !== saved.unused ||
    (!unused &&
      (url.trim() !== saved.url || apiKey.trim() !== '' || removeApiKey))
  const busy = saving || testing

  useUnsavedChangesWarning(dirty)

  // Returns the input when the address is valid, so both buttons stop on the same inline error
  const validate = ({ required }: { required: boolean }) => {
    const input = { url, apiKey, removeApiKey, unused }
    // The fields are disabled, so there is nothing in them to correct
    if (unused) return input
    const result = storeSystemSettingsSchema.shape.url.safeParse(url)
    // A blank address turns the system off when saved, but there is nothing to test
    const error =
      required && url.trim() === ''
        ? 'Digite o endereço do sistema da loja para testar.'
        : result.error?.issues[0]?.message
    if (!error) return input
    setUrlError(error)
    urlInput.current?.focus()
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const input = validate({ required: false })
    if (!input) return
    startSave(async () => {
      const result = await saveStoreSystemAction(input)
      toast.dismiss()
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setSaved(result.settings)
      setUrl(result.settings.url)
      setApiKey('')
      setRemoveApiKey(false)
      toast.success(getSavedMessage(result.settings))
    })
  }

  const test = () => {
    const input = validate({ required: true })
    if (!input) return
    startTest(async () => {
      const result = await testStoreSystemAction(input)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      toast.success('O sistema da loja respondeu.')
    })
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Sistema da loja
        </h1>
        <p className="text-muted-foreground">
          Com o endereço da API de produtos do sistema de gestão, a oferta busca
          o preço do dia de cada produto. Sem endereço, os preços são digitados
          à mão.
        </p>
      </header>

      <form noValidate onSubmit={save} className="flex flex-col gap-8">
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox
              id="store-system-unused"
              checked={unused}
              aria-describedby="store-system-unused-description"
              onCheckedChange={(checked) => {
                setUnused(checked)
                setUrlError(undefined)
              }}
            />
            <FieldContent>
              <FieldLabel htmlFor="store-system-unused">
                Não uso um sistema com API de produtos
              </FieldLabel>
              <FieldDescription id="store-system-unused-description">
                Esconde Atualizar preços e Conferir oferta na oferta.
                {saved.url !== '' &&
                  ' Ao salvar, o endereço e a chave são apagados.'}
              </FieldDescription>
            </FieldContent>
          </Field>
          <Field data-invalid={urlError ? true : undefined}>
            <FieldLabel htmlFor={URL_ID}>Endereço da API</FieldLabel>
            <Input
              ref={urlInput}
              id={URL_ID}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              disabled={unused}
              placeholder="http://192.168.0.10:3333"
              value={url}
              aria-invalid={urlError ? true : undefined}
              aria-describedby={
                urlError
                  ? `${URL_ID}-description ${URL_ERROR_ID}`
                  : `${URL_ID}-description`
              }
              onChange={(event) => {
                setUrl(event.target.value)
                setUrlError(undefined)
              }}
            />
            <FieldDescription id={`${URL_ID}-description`}>
              Deixe em branco e salve para desligar o sistema da loja.
            </FieldDescription>
            {urlError && <FieldError id={URL_ERROR_ID}>{urlError}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="store-system-key">Chave da API</FieldLabel>
            <Input
              id="store-system-key"
              type="password"
              // Browsers ignore "off" on a password field and would fill a saved login in
              autoComplete="new-password"
              disabled={removeApiKey || unused}
              spellCheck={false}
              value={apiKey}
              aria-describedby="store-system-key-description"
              onChange={(event) => setApiKey(event.target.value)}
            />
            <FieldDescription id="store-system-key-description">
              {saved.hasApiKey
                ? 'Há uma chave salva, que não aparece aqui. Deixe em branco para mantê-la.'
                : 'Opcional, se a API pedir uma.'}
            </FieldDescription>
          </Field>
          {saved.hasApiKey && !unused && (
            <Field orientation="horizontal">
              <Checkbox
                id="store-system-remove-key"
                checked={removeApiKey}
                onCheckedChange={(checked) => setRemoveApiKey(checked)}
              />
              <FieldLabel htmlFor="store-system-remove-key">
                Remover a chave salva
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy || unused}
            focusableWhenDisabled
            onClick={test}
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
