'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Download, Plus, Save, Trash2 } from 'lucide-react'
import { type FormEvent, useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { PosterFormatToggle } from '@/app/components/blocks/poster/poster-format-toggle'
import { Button } from '@/app/components/ui/shadcn/button'
import { Input } from '@/app/components/ui/shadcn/input'
import { Label } from '@/app/components/ui/shadcn/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { Textarea } from '@/app/components/ui/shadcn/textarea'
import {
  ToggleGroup,
  ToggleGroupItem
} from '@/app/components/ui/shadcn/toggle-group'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import { toLocalIsoDate } from '@/models/notice/dates'
import {
  applyNoticeKind,
  applyNoticeTheme,
  getNextNoticeDay,
  GREETING_MESSAGE_MAX_LENGTH,
  isNoticeKind,
  isNoticeTheme,
  isSameNoticeContent,
  NOTICE_MAX_DAYS,
  type NoticeContent,
  type NoticeDay,
  type NoticeGreeting,
  noticeKinds,
  noticeThemes
} from '@/models/notice/notice'
import {
  type Brand,
  getPageTemplate,
  type PosterTemplate
} from '@/models/poster/poster'
import type { SaveVersion } from '@/models/save-version/save-version'

import { saveNoticeAction } from './actions'
import { NoticeStage } from './notice-stage'

type NoticeEditorProps = {
  brand: Brand
  templates: PosterTemplate[]
  initialContent: NoticeContent
  // What the editor opened, sent with each save so it never undoes another one (#169)
  version: SaveVersion
}

const downloadPng = async (content: NoticeContent) => {
  try {
    const parameters = new URLSearchParams({ dados: JSON.stringify(content) })
    const response = await fetch(`/avisos/imagem.png?${parameters}`)
    if (!response.ok) return false
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = `aviso-${content.format === 'story' ? 'stories' : 'feed'}.png`
    link.click()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}

export const NoticeEditor = ({
  brand,
  templates,
  initialContent,
  version: initialVersion
}: NoticeEditorProps) => {
  const id = useId()
  const [content, setContent] = useState(initialContent)
  const [downloading, setDownloading] = useState(false)
  const [status, setStatus] = useState('')
  const [savedContent, setSavedContent] = useState(initialContent)
  const [version, setVersion] = useState(initialVersion)
  const [saving, startSave] = useTransition()
  const { reloading, showConflict, conflictDialog } =
    useSaveConflict('do aviso')
  useUnsavedChangesWarning(
    !isSameNoticeContent(content, savedContent) && !reloading
  )
  const addDayButton = useRef<HTMLButtonElement>(null)
  const template = getPageTemplate(templates, content.templateId)

  const update = (changes: Partial<NoticeContent>) =>
    setContent((current) => ({ ...current, ...changes }))

  const updateGreeting = (changes: Partial<NoticeGreeting>) =>
    setContent((current) => ({
      ...current,
      greeting: { ...current.greeting, ...changes }
    }))

  const updateDay = (index: number, changes: Partial<NoticeDay>) =>
    setContent((current) => ({
      ...current,
      days: current.days.map((day, dayIndex) =>
        dayIndex === index ? { ...day, ...changes } : day
      )
    }))

  const addDay = () =>
    setContent((current) => ({
      ...current,
      days: [...current.days, getNextNoticeDay(current.days.at(-1))]
    }))

  const removeDay = (index: number) => {
    // The row goes away with the button that had focus, so it moves to the add button, which
    // is only enabled once the list is shorter
    flushSync(() => {
      setContent((current) => ({
        ...current,
        days: current.days.toSpliced(index, 1)
      }))
    })
    setStatus(`Dia ${index + 1} removido.`)
    addDayButton.current?.focus()
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const requested = content
    startSave(async () => {
      const result = await saveNoticeAction(requested, version)
      if (result.status === 'conflict') {
        showConflict(result.savedAt)
        return
      }
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setSavedContent(result.content)
      setVersion(result.version)
      toast.success('Aviso salvo.')
    })
  }

  const download = async () => {
    setDownloading(true)
    const downloaded = await downloadPng(content)
    setDownloading(false)
    if (!downloaded) {
      toast.error('Não foi possível gerar a imagem. Tente de novo.', {
        duration: Infinity
      })
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {conflictDialog}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Avisos</h1>
        <p className="text-muted-foreground">
          Uma arte com os horários da loja ou uma mensagem para os clientes, em
          feriados e datas especiais.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_min(40vw,calc((100dvh-6rem)*0.8))]">
        <form onSubmit={save} className="flex min-w-0 flex-col gap-8">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <div className="flex flex-col gap-2">
              <p id={`${id}-kind`} className="text-sm font-medium">
                Tipo
              </p>
              <ToggleGroup
                variant="outline"
                spacing={0}
                aria-labelledby={`${id}-kind`}
                value={[content.kind]}
                onValueChange={([kind]) => {
                  if (!isNoticeKind(kind)) return
                  setContent((current) =>
                    applyNoticeKind(current, kind, brand.name)
                  )
                }}
              >
                {noticeKinds.map(({ id: value, name }) => (
                  <ToggleGroupItem key={value} value={value}>
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div className="flex flex-col gap-2">
              <p id={`${id}-format`} className="text-sm font-medium">
                Formato
              </p>
              <PosterFormatToggle
                aria-labelledby={`${id}-format`}
                value={content.format}
                onValueChange={(format) => update({ format })}
              />
            </div>

            <Select
              items={noticeThemes.map(({ id: value, name }) => ({
                value,
                label: name
              }))}
              value={content.theme}
              onValueChange={(theme) => {
                if (!isNoticeTheme(theme)) return
                setContent((current) =>
                  applyNoticeTheme(
                    current,
                    theme,
                    toLocalIsoDate(new Date()),
                    brand.name
                  )
                )
              }}
            >
              <div className="flex flex-col gap-2">
                <SelectPrimitive.Label className="w-fit text-sm font-medium">
                  Tema
                </SelectPrimitive.Label>
                <SelectTrigger className="min-w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {noticeThemes.map(({ id: value, name }) => (
                    <SelectItem key={value} value={value}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </div>
            </Select>

            {content.theme === 'store' && templates.length > 1 && (
              <Select
                items={templates.map(({ id: value, name }) => ({
                  value,
                  label: name
                }))}
                value={template?.id ?? null}
                onValueChange={(templateId) => {
                  if (templateId) update({ templateId })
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

          {content.kind === 'greeting' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${id}-greeting-title`}>Título</Label>
                <Input
                  id={`${id}-greeting-title`}
                  value={content.greeting.title}
                  maxLength={40}
                  onChange={(event) =>
                    updateGreeting({ title: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${id}-greeting-signature`}>
                  Assinatura (opcional)
                </Label>
                <Input
                  id={`${id}-greeting-signature`}
                  value={content.greeting.signature}
                  maxLength={40}
                  onChange={(event) =>
                    updateGreeting({ signature: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <Label htmlFor={`${id}-greeting-message`}>Mensagem</Label>
                <Textarea
                  id={`${id}-greeting-message`}
                  aria-describedby={`${id}-greeting-hint`}
                  value={content.greeting.message}
                  maxLength={GREETING_MESSAGE_MAX_LENGTH}
                  onChange={(event) =>
                    updateGreeting({ message: event.target.value })
                  }
                />
                <p
                  id={`${id}-greeting-hint`}
                  className="text-sm text-muted-foreground"
                >
                  Até {GREETING_MESSAGE_MAX_LENGTH} caracteres. Para destacar um
                  trecho, escreva entre asteriscos, como em *clientes e amigos*.
                  Uma linha em branco separa a mensagem com um traço.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`${id}-title`}>Título</Label>
                  <Input
                    id={`${id}-title`}
                    value={content.title}
                    maxLength={60}
                    onChange={(event) => update({ title: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`${id}-message`}>
                    Mensagem final (opcional)
                  </Label>
                  <Input
                    id={`${id}-message`}
                    value={content.message}
                    maxLength={40}
                    onChange={(event) =>
                      update({ message: event.target.value })
                    }
                  />
                </div>
              </div>

              <section
                aria-labelledby={`${id}-days`}
                className="flex flex-col gap-4"
              >
                <h2 id={`${id}-days`} className="text-lg font-semibold">
                  Dias
                </h2>
                <ol className="flex flex-col gap-3">
                  {content.days.map((day, index) => {
                    const dayId = `${id}-day-${index}`
                    return (
                      <li
                        // Days have no id; removing one moves the focus away from the list
                        key={index}
                        aria-label={`Dia ${index + 1}`}
                        className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-[auto_minmax(0,1fr)]"
                      >
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`${dayId}-date`}>Data</Label>
                          <Input
                            id={`${dayId}-date`}
                            type="date"
                            value={day.date}
                            onChange={(event) =>
                              updateDay(index, { date: event.target.value })
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`${dayId}-name`}>
                            Nome (opcional)
                          </Label>
                          <Input
                            id={`${dayId}-name`}
                            value={day.name}
                            maxLength={30}
                            placeholder="Véspera de Natal"
                            onChange={(event) =>
                              updateDay(index, { name: event.target.value })
                            }
                          />
                        </div>
                        <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
                          <div className="flex flex-col gap-2">
                            <p
                              id={`${dayId}-status`}
                              className="text-sm font-medium"
                            >
                              Situação
                            </p>
                            <ToggleGroup
                              variant="outline"
                              spacing={0}
                              aria-labelledby={`${dayId}-status`}
                              value={[day.open ? 'open' : 'closed']}
                              onValueChange={([status]) => {
                                if (status) {
                                  updateDay(index, { open: status === 'open' })
                                }
                              }}
                            >
                              <ToggleGroupItem value="open">
                                Aberto
                              </ToggleGroupItem>
                              <ToggleGroupItem value="closed">
                                Fechado
                              </ToggleGroupItem>
                            </ToggleGroup>
                          </div>
                          {day.open && (
                            <>
                              <div className="flex flex-col gap-2">
                                <Label htmlFor={`${dayId}-opens`}>Das</Label>
                                <Input
                                  id={`${dayId}-opens`}
                                  type="time"
                                  value={day.opensAt}
                                  onChange={(event) =>
                                    updateDay(index, {
                                      opensAt: event.target.value
                                    })
                                  }
                                />
                              </div>
                              <div className="flex flex-col gap-2">
                                <Label htmlFor={`${dayId}-closes`}>Até</Label>
                                <Input
                                  id={`${dayId}-closes`}
                                  type="time"
                                  value={day.closesAt}
                                  onChange={(event) =>
                                    updateDay(index, {
                                      closesAt: event.target.value
                                    })
                                  }
                                />
                              </div>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            className="ml-auto"
                            disabled={content.days.length === 1}
                            onClick={() => removeDay(index)}
                          >
                            <Trash2 data-icon="inline-start" aria-hidden />
                            Remover dia
                            <span className="sr-only"> {index + 1}</span>
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ol>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    ref={addDayButton}
                    variant="outline"
                    disabled={content.days.length >= NOTICE_MAX_DAYS}
                    onClick={addDay}
                  >
                    <Plus data-icon="inline-start" aria-hidden />
                    Adicionar dia
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Até {NOTICE_MAX_DAYS} dias por arte.
                  </p>
                  <p aria-live="polite" className="sr-only">
                    {status}
                  </p>
                </div>
              </section>
            </>
          )}

          <div className="flex border-t border-border pt-6">
            <Button
              type="submit"
              size="lg"
              disabled={saving}
              focusableWhenDisabled
              className="sm:ml-auto"
            >
              {saving ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Save data-icon="inline-start" aria-hidden />
              )}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>

        <aside
          aria-labelledby={`${id}-preview`}
          className="flex flex-col items-center gap-3 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)] lg:self-start"
        >
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <h2 id={`${id}-preview`} className="text-lg font-semibold">
              Pré-visualização
            </h2>
            <Button
              onClick={download}
              disabled={downloading}
              focusableWhenDisabled
            >
              {downloading ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Download data-icon="inline-start" aria-hidden />
              )}
              {downloading ? 'Gerando imagem…' : 'Baixar imagem'}
            </Button>
          </div>
          {template && (
            <NoticeStage
              brand={brand}
              template={template}
              content={content}
              className={
                content.format === 'story'
                  ? 'aspect-9/16 w-full max-w-md lg:aspect-auto lg:max-w-none lg:flex-1 lg:items-start'
                  : 'aspect-4/5 w-full max-w-xl lg:aspect-auto lg:max-w-none lg:flex-1 lg:items-start'
              }
            />
          )}
        </aside>
      </div>
    </div>
  )
}
