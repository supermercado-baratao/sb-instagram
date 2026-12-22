import { ChevronDown, Pipette, Trash2, TriangleAlert } from 'lucide-react'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/app/components/ui/shadcn/collapsible'
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import type { TemplateDraft } from '@/models/brand/brand'
import {
  getLowContrastParts,
  getPosterPartColors,
  getPosterPartName
} from '@/models/poster/part-colors'

import { ColorField } from './color-field'
import { PartColorsFields } from './part-colors-fields'

type TemplateFieldsProps = {
  id: string
  number: number
  template: TemplateDraft
  invalid: boolean
  // Points the invalid name at the status message, which holds the reason
  errorId: string
  canRemove: boolean
  onChange: (template: TemplateDraft) => void
  onRemove: () => void
  onSuggestColors: () => void
}

export const getTemplateLabel = (template: TemplateDraft, number: number) =>
  template.name.trim() || `Modelo ${number}`

export const TemplateFields = ({
  id,
  number,
  template,
  invalid,
  errorId,
  canRemove,
  onChange,
  onRemove,
  onSuggestColors
}: TemplateFieldsProps) => {
  const label = getTemplateLabel(template, number)
  const nameInvalid = invalid && template.name.trim() === ''
  const setColor = (color: keyof TemplateDraft['colors'], value: string) =>
    onChange({ ...template, colors: { ...template.colors, [color]: value } })
  const changedParts = Object.keys(template.partColors ?? {}).length
  const lowContrast = getLowContrastParts(getPosterPartColors(template))
  const lowContrastId = `${id}-low-contrast`

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      {/* Every row repeats the color labels, so the legend tells which template they belong to */}
      <FieldSet className="flex-row flex-wrap items-end gap-4">
        <FieldLegend className="sr-only">{label}</FieldLegend>
        <Field
          className="min-w-40 flex-1"
          data-invalid={nameInvalid ? true : undefined}
        >
          <FieldLabel htmlFor={`${id}-name`}>
            Nome do modelo {number}
          </FieldLabel>
          <Input
            id={`${id}-name`}
            autoComplete="off"
            aria-invalid={nameInvalid ? true : undefined}
            aria-describedby={nameInvalid ? errorId : undefined}
            value={template.name}
            onChange={(event) =>
              onChange({ ...template, name: event.target.value })
            }
          />
        </Field>
        <ColorField
          id={`${id}-primary`}
          label="Cor principal"
          value={template.colors.primary}
          onChange={(value) => setColor('primary', value)}
        />
        <ColorField
          id={`${id}-accent`}
          label="Cor de destaque"
          value={template.colors.accent}
          onChange={(value) => setColor('accent', value)}
        />
        <Button
          type="button"
          variant="outline"
          aria-label={`Usar cores do logo em ${label}`}
          onClick={onSuggestColors}
        >
          <Pipette data-icon="inline-start" aria-hidden />
          Usar cores do logo
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remover ${label}`}
          disabled={!canRemove}
          focusableWhenDisabled
          onClick={onRemove}
        >
          <Trash2 aria-hidden />
        </Button>
      </FieldSet>
      {lowContrast.length > 0 && (
        <p id={lowContrastId} className="flex items-start gap-2 text-sm">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden
          />
          {`Pouco contraste em ${new Intl.ListFormat('pt-BR', {
            type: 'conjunction'
          }).format(
            lowContrast.map(({ role }) => getPosterPartName(role).toLowerCase())
          )}: difícil de ler no celular. Ajuste em Cores de cada parte.`}
        </p>
      )}
      <Collapsible className="flex flex-col gap-4">
        <CollapsibleTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              className="self-start data-panel-open:[&>svg]:rotate-180"
              aria-describedby={
                lowContrast.length > 0 ? lowContrastId : undefined
              }
            />
          }
        >
          <ChevronDown
            data-icon="inline-start"
            className="transition-transform"
            aria-hidden
          />
          Cores de cada parte
          {changedParts > 0 &&
            ` · ${changedParts} ${changedParts === 1 ? 'alterada' : 'alteradas'}`}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <PartColorsFields
            id={id}
            template={template}
            lowContrast={lowContrast}
            onChange={(partColors) => onChange({ ...template, partColors })}
          />
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}
