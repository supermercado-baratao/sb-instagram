'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Plus, Save } from 'lucide-react'
import { type FormEvent, useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { getSampleSheet } from '@/app/components/blocks/sign/samples'
import { SignSheet } from '@/app/components/blocks/sign/sign-sheet'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import type { PosterTemplate } from '@/models/poster/poster'
import type { SaveVersion } from '@/models/save-version/save-version'
import { getSignColors, type SignColorOverrides } from '@/models/sign/colors'
import {
  isSameSignSettings,
  type SignSettings,
  type SignSettingsContent
} from '@/models/sign/settings'
import type { SignStyle } from '@/models/sign/sign'
import {
  createSignSizeDraft,
  duplicateSignSize,
  getSignSizeError,
  getSignSizesError,
  getSizeGrid,
  SIGN_SIZE_LIMITS,
  type SignSizeDraft,
  type SignSizeField,
  suggestSignLayout
} from '@/models/sign/size'

import { saveSignSettingsAction } from './actions'
import { ChoiceToggle } from './choice-toggle'
import { SignColorsFields } from './sign-colors-fields'
import { getSizeFieldId, getSizeLabel, SizeCard } from './size-card'

const focusLater = (elementId: string) =>
  document.querySelector<HTMLElement>(`#${CSS.escape(elementId)}`)?.focus()

// New sizes have no id until they are saved, so each card gets a key that follows it
type SizeRow = { key: number; size: SignSizeDraft }

type SizeErrorState = {
  key: number
  field: SignSizeField
  message: string
}

const previewStyles = [
  { id: 'regular', name: 'Comum' },
  { id: 'promotion', name: 'Promoção' }
] as const satisfies readonly { id: SignStyle; name: string }[]

type SignSettingsFormProps = {
  templates: PosterTemplate[]
  initialSettings: SignSettings
  // What the form opened, sent with each save so it never undoes another one (#169)
  version: SaveVersion
  usedSizeIds: string[]
}

export const SignSettingsForm = ({
  templates,
  initialSettings,
  version: initialVersion,
  usedSizeIds
}: SignSettingsFormProps) => {
  const id = useId()
  const [rows, setRows] = useState<SizeRow[]>(() =>
    initialSettings.sizes.map((size, index) => ({ key: index, size }))
  )
  const [colors, setColors] = useState(initialSettings.colors)
  const [saved, setSaved] = useState<SignSettingsContent>(initialSettings)
  const [version, setVersion] = useState(initialVersion)
  const [error, setError] = useState<SizeErrorState>()
  const [previewKey, setPreviewKey] = useState<number>()
  const [previewStyle, setPreviewStyle] = useState<SignStyle>('regular')
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  // A new size follows its measures to a box or a strip until the store picks one (#192)
  const [pickedLayouts, setPickedLayouts] = useState(new Set<number>())
  const [status, setStatus] = useState('')
  const [saving, startSave] = useTransition()
  const nextKey = useRef(rows.length)
  const { reloading, showConflict, conflictDialog } =
    useSaveConflict('das placas')

  const content: SignSettingsContent = {
    sizes: rows.map(({ size }) => size),
    colors
  }
  const dirty = !isSameSignSettings(content, saved)
  useUnsavedChangesWarning(dirty && !reloading)

  const used = new Set(usedSizeIds)
  const template =
    templates.find((item) => item.id === templateId) ?? templates[0]
  const previewRow = rows.find(({ key }) => key === previewKey) ?? rows[0]
  const canAdd = rows.length < SIGN_SIZE_LIMITS.count
  const cardId = (key: number) => `${id}-size-${key}`

  const updateSize = (key: number, changes: Partial<SignSizeDraft>) => {
    if (error?.key === key) setError(undefined)
    if (changes.layout !== undefined) {
      setPickedLayouts((current) => new Set(current).add(key))
    }
    setRows((current) =>
      current.map((row) => {
        if (row.key !== key) return row
        const size = { ...row.size, ...changes }
        const follows =
          size.id === null &&
          changes.layout === undefined &&
          !pickedLayouts.has(key) &&
          !getSignSizeError(size)
        return {
          key,
          size: follows
            ? { ...size, layout: suggestSignLayout(getSizeGrid(size)) }
            : size
        }
      })
    )
  }

  const insertSize = (size: SignSizeDraft, index: number) => {
    const key = nextKey.current
    nextKey.current += 1
    flushSync(() => {
      setRows((current) => current.toSpliced(index, 0, { key, size }))
      setPreviewKey(key)
    })
    focusLater(getSizeFieldId(cardId(key), 'name'))
  }

  const moveSize = (index: number, offset: -1 | 1) => {
    const target = index + offset
    const row = rows[index]
    flushSync(() => {
      setRows((current) => {
        const next = current.toSpliced(index, 1)
        return next.toSpliced(target, 0, current[index])
      })
    })
    setStatus(
      `${getSizeLabel(row.size, index + 1)} passou para a posição ${target + 1}.`
    )
    // The card moved, so the focus goes back to its button, or to the other one at an edge
    const atEdge = target === 0 || target === rows.length - 1
    const button = offset === -1 ? 'up' : 'down'
    const other = offset === -1 ? 'down' : 'up'
    focusLater(`${cardId(row.key)}-${atEdge ? other : button}`)
  }

  const removeSize = (index: number) => {
    const row = rows[index]
    // The next card takes the place of the removed one, or the previous one at the end
    const neighbor = rows[index + 1] ?? rows[index - 1]
    flushSync(() => {
      setRows((current) => current.toSpliced(index, 1))
      if (error?.key === row.key) setError(undefined)
    })
    setStatus(`Tamanho ${getSizeLabel(row.size, index + 1)} excluído.`)
    if (neighbor) focusLater(getSizeFieldId(cardId(neighbor.key), 'name'))
  }

  const setTemplateColors = (overrides: SignColorOverrides) => {
    if (!template) return
    setColors((current) => ({ ...current, [template.id]: overrides }))
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const invalid = getSignSizesError(content.sizes)
    if (invalid) {
      const { field } = invalid
      if (field === 'sizes') {
        toast.error(invalid.message, { duration: Infinity })
        return
      }
      const row = rows[invalid.index]
      flushSync(() => {
        setError({
          key: row.key,
          field,
          message: invalid.message
        })
        setPreviewKey(row.key)
      })
      focusLater(getSizeFieldId(cardId(row.key), field))
      return
    }
    const requested = content
    startSave(async () => {
      const result = await saveSignSettingsAction(requested, version)
      if (result.status === 'conflict') {
        showConflict(result.savedAt)
        return
      }
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      // The server gives new sizes their ids, in the order they were sent
      setRows((current) =>
        current.map((row, index) => ({
          key: row.key,
          size: result.settings.sizes[index] ?? row.size
        }))
      )
      setColors(result.settings.colors)
      setSaved(result.settings)
      setVersion(result.version)
      toast.success('Placas salvas.')
    })
  }

  const previewSize = previewRow && {
    ...previewRow.size,
    id: previewRow.size.id ?? 'nova'
  }
  const previewSheet =
    previewSize && !getSignSizeError(previewSize)
      ? getSampleSheet(
          previewSize,
          previewStyle,
          getSignColors(template, template ? colors[template.id] : undefined)
        )
      : undefined

  return (
    <div className="flex flex-col gap-8">
      {conflictDialog}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Tamanhos e cores das placas</h1>
        <p className="text-muted-foreground">
          Os tamanhos e as cores das placas de preço, impressas em folhas A4.
        </p>
      </header>

      <form
        onSubmit={save}
        className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
      >
        <div className="flex min-w-0 flex-col gap-10">
          <section
            aria-labelledby={`${id}-sizes`}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id={`${id}-sizes`} className="text-lg font-semibold">
                  Tamanhos
                </h2>
                <p className="text-sm text-muted-foreground">
                  Divida a folha em partes iguais ou dê as medidas da placa, e o
                  app põe quantas couberem na folha. A lista de placas e a
                  impressão seguem esta ordem.
                </p>
                {!canAdd && (
                  <p
                    id={`${id}-limit`}
                    className="text-sm text-muted-foreground"
                  >
                    Até {SIGN_SIZE_LIMITS.count} tamanhos: exclua um para criar
                    outro.
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!canAdd}
                focusableWhenDisabled
                aria-describedby={canAdd ? undefined : `${id}-limit`}
                onClick={() =>
                  insertSize(createSignSizeDraft(content.sizes), rows.length)
                }
              >
                <Plus data-icon="inline-start" aria-hidden />
                Adicionar tamanho
              </Button>
            </div>
            <ul className="flex flex-col gap-3">
              {rows.map((row, index) => (
                <SizeCard
                  key={row.key}
                  id={cardId(row.key)}
                  number={index + 1}
                  size={row.size}
                  inUse={row.size.id !== null && used.has(row.size.id)}
                  canRemove={rows.length > 1}
                  canAdd={canAdd}
                  limitHintId={`${id}-limit`}
                  isFirst={index === 0}
                  isLast={index === rows.length - 1}
                  error={error?.key === row.key ? error : undefined}
                  onChange={(changes) => updateSize(row.key, changes)}
                  onMove={(offset) => moveSize(index, offset)}
                  onDuplicate={() =>
                    insertSize(
                      duplicateSignSize(row.size, content.sizes),
                      index + 1
                    )
                  }
                  onRemove={() => removeSize(index)}
                  onPreview={() => setPreviewKey(row.key)}
                />
              ))}
            </ul>
          </section>

          {template && (
            <section
              aria-labelledby={`${id}-colors`}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2 id={`${id}-colors`} className="text-lg font-semibold">
                    Cores
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {templates.length > 1
                      ? 'Cada modelo da marca tem as cores da sua placa. '
                      : ''}
                    A cor que não mudar segue o modelo da marca ou as placas
                    impressas da loja.
                  </p>
                </div>
                {templates.length > 1 && (
                  <Select
                    items={templates.map(({ id: value, name }) => ({
                      value,
                      label: name
                    }))}
                    value={template.id}
                    onValueChange={(value) => {
                      if (value) setTemplateId(value)
                    }}
                  >
                    <div className="flex flex-col gap-2">
                      <SelectPrimitive.Label className="w-fit text-sm font-medium">
                        Modelo
                      </SelectPrimitive.Label>
                      <SelectTrigger className="min-w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map(({ id: value, name }) => (
                          <SelectItem key={value} value={value}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </div>
                  </Select>
                )}
              </div>
              <SignColorsFields
                id={`${id}-color`}
                template={template}
                overrides={colors[template.id]}
                onChange={setTemplateColors}
              />
            </section>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={saving || !dirty}
              focusableWhenDisabled
            >
              {saving ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Save data-icon="inline-start" aria-hidden />
              )}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </div>

        <aside
          aria-labelledby={`${id}-preview`}
          className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start"
        >
          <div className="flex flex-col gap-1">
            <h2 id={`${id}-preview`} className="text-lg font-semibold">
              Prévia
            </h2>
            {previewRow && (
              <p className="text-sm text-muted-foreground">
                {getSizeLabel(previewRow.size, rows.indexOf(previewRow) + 1)}
                {template && templates.length > 1 ? `, ${template.name}` : ''}
              </p>
            )}
          </div>
          <ChoiceToggle
            label="Estilo"
            value={previewStyle}
            options={previewStyles}
            onChange={setPreviewStyle}
          />
          <div className="rounded-lg bg-muted p-4">
            {previewSheet ? (
              <SignSheet
                sheet={previewSheet}
                className={
                  previewSheet.orientation === 'portrait'
                    ? 'mx-auto w-2/3 shadow-sm'
                    : 'w-full shadow-sm'
                }
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Confira as medidas para ver a folha.
              </p>
            )}
          </div>
        </aside>
      </form>

      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}
